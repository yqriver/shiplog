import { CarrierAdapter, CarrierEvent } from "./types";
import { ValidationError } from "@/lib/errors";

function parseDate(value: unknown): Date {
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    if (!isNaN(date.getTime())) return date;
  }
  throw new ValidationError("Invalid event timestamp");
}

function parseLocation(raw: unknown): string | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const loc = raw as Record<string, unknown>;
  const parts = [loc.country, loc.city, loc.location]
    .filter((p): p is string => typeof p === "string" && p.length > 0)
    .join(", ");
  return parts.length > 0 ? parts : undefined;
}

export const fourPxAdapter: CarrierAdapter = {
  carrier: "4PX",
  normalize(raw: unknown): CarrierEvent[] {
    if (!Array.isArray(raw)) {
      throw new ValidationError("4PX payload must be an array of events");
    }

    return raw.map((item, index) => {
      if (typeof item !== "object" || item === null) {
        throw new ValidationError(`4PX event at index ${index} is not an object`);
      }

      const event = item as Record<string, unknown>;

      return {
        rawEventId: typeof event.trackingEventId === "string"
          ? event.trackingEventId
          : undefined,
        statusCode: typeof event.statusCode === "string"
          ? event.statusCode
          : undefined,
        statusDescription: typeof event.statusDescription === "string"
          ? event.statusDescription
          : typeof event.description === "string"
          ? event.description
          : undefined,
        location: parseLocation(event.location),
        occurredAt: parseDate(event.occurredAt ?? event.eventTime ?? event.time),
      };
    });
  },
};

export const yanwenAdapter: CarrierAdapter = {
  carrier: "Yanwen",
  normalize(raw: unknown): CarrierEvent[] {
    if (!Array.isArray(raw)) {
      throw new ValidationError("Yanwen payload must be an array of events");
    }

    return raw.map((item, index) => {
      if (typeof item !== "object" || item === null) {
        throw new ValidationError(
          `Yanwen event at index ${index} is not an object`,
        );
      }

      const event = item as Record<string, unknown>;

      return {
        rawEventId: typeof event.eventId === "string"
          ? event.eventId
          : undefined,
        statusCode: typeof event.statusCode === "string"
          ? event.statusCode
          : typeof event.status === "string"
          ? event.status
          : undefined,
        statusDescription: typeof event.statusDescription === "string"
          ? event.statusDescription
          : typeof event.details === "string"
          ? event.details
          : undefined,
        location: parseLocation(event.location),
        occurredAt: parseDate(event.occurredAt ?? event.eventTime ?? event.date),
      };
    });
  },
};

export const cainiaoAdapter: CarrierAdapter = {
  carrier: "Cainiao",
  normalize(raw: unknown): CarrierEvent[] {
    const payload = typeof raw === "string" ? JSON.parse(raw) : raw;

    if (!Array.isArray(payload)) {
      throw new ValidationError("Cainiao payload must be an array of events");
    }

    return payload.map((item, index) => {
      if (typeof item !== "object" || item === null) {
        throw new ValidationError(
          `Cainiao event at index ${index} is not an object`,
        );
      }

      const event = item as Record<string, unknown>;

      return {
        rawEventId: typeof event.eventId === "string"
          ? event.eventId
          : undefined,
        statusCode: typeof event.statusCode === "string"
          ? event.statusCode
          : typeof event.status === "string"
          ? event.status
          : undefined,
        statusDescription: typeof event.statusDescription === "string"
          ? event.statusDescription
          : typeof event.description === "string"
          ? event.description
          : undefined,
        location: parseLocation(event.location),
        occurredAt: parseDate(event.occurredAt ?? event.eventTime ?? event.time),
      };
    });
  },
};

const adapters: Record<string, CarrierAdapter> = {
  "4PX": fourPxAdapter,
  Yanwen: yanwenAdapter,
  Cainiao: cainiaoAdapter,
};

export function getCarrierAdapter(carrier: string): CarrierAdapter {
  const adapter = adapters[carrier];
  if (!adapter) {
    throw new ValidationError(`Unsupported carrier: ${carrier}`);
  }
  return adapter;
}
