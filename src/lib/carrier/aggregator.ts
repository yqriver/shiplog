/**
 * Minimal tracking-aggregator client.
 *
 * This implementation uses a simple fetch-based transport and returns
 * raw carrier payloads that the adapters normalize. In production,
 * replace this with the real 17track/AfterShip REST API contract.
 */

import { CarrierError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export interface TrackingRequest {
  trackingNumber: string;
  carrier: string;
}

export interface TrackingResult {
  trackingNumber: string;
  carrier: string;
  rawEvents: unknown;
}

interface AggregatorConfig {
  provider: string;
  apiKey: string;
  baseUrl: string;
  timeoutMs: number;
  retries: number;
}

function loadConfig(): AggregatorConfig {
  const provider = process.env.TRACKING_AGGREGATOR_PROVIDER ?? "17track";
  const apiKey = process.env.TRACKING_AGGREGATOR_API_KEY;

  if (!apiKey) {
    throw new CarrierError(
      "TRACKING_AGGREGATOR_API_KEY is not configured",
      provider,
    );
  }

  const baseUrl =
    process.env.TRACKING_AGGREGATOR_BASE_URL ??
    (provider === "aftership"
      ? "https://api.aftership.com/v4"
      : "https://api.17track.net/v1");

  const timeoutMs = Number(process.env.TRACKING_AGGREGATOR_TIMEOUT_MS ?? "10000");
  const retries = Number(process.env.TRACKING_AGGREGATOR_RETRIES ?? "2");

  return {
    provider,
    apiKey,
    baseUrl,
    timeoutMs,
    retries,
  };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  config: AggregatorConfig,
): Promise<Response> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= config.retries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, options, config.timeoutMs);

      if (response.status >= 500) {
        throw new CarrierError(
          `Aggregator returned ${response.status}`,
          config.provider,
        );
      }

      return response;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      logger.warn("Aggregator request failed, retrying", {
        provider: config.provider,
        attempt: attempt + 1,
        error: lastError.message,
      });
    }
  }

  throw new CarrierError(
    `Aggregator request failed after ${config.retries + 1} attempts`,
    config.provider,
    lastError,
  );
}

/**
 * Query the aggregator for a single tracking number.
 *
 * The return value is intentionally raw so adapters can normalize it.
 */
export async function queryTracking(
  request: TrackingRequest,
): Promise<TrackingResult> {
  const config = loadConfig();
  const url = `${config.baseUrl}/trackings/${encodeURIComponent(request.carrier)}/${encodeURIComponent(request.trackingNumber)}`;

  logger.info("Querying aggregator", {
    provider: config.provider,
    carrier: request.carrier,
    trackingNumber: request.trackingNumber,
  });

  const response = await fetchWithRetry(
    url,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
    },
    config,
  );

  if (response.status === 404) {
    return {
      trackingNumber: request.trackingNumber,
      carrier: request.carrier,
      rawEvents: [],
    };
  }

  if (!response.ok) {
    throw new CarrierError(
      `Aggregator returned ${response.status}`,
      config.provider,
    );
  }

  const body = (await response.json()) as { data?: { events?: unknown } };

  return {
    trackingNumber: request.trackingNumber,
    carrier: request.carrier,
    rawEvents: body.data?.events ?? [],
  };
}
