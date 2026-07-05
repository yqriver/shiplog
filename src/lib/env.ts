import { logger } from "@/lib/logger";

const requiredSecrets = [
  "DATABASE_URL",
  "FOUNDER_USERNAME",
  "FOUNDER_PASSWORD",
  "SESSION_SECRET",
];

interface EnvValidation {
  ok: boolean;
  missing: string[];
}

export function validateRequiredEnv(): EnvValidation {
  const missing = requiredSecrets.filter(
    (key) => !process.env[key] || process.env[key]?.trim().length === 0,
  );

  if (missing.length > 0) {
    logger.error("Missing required environment variables", { missing });
  }

  return { ok: missing.length === 0, missing };
}

export function assertRequiredEnv(): void {
  const validation = validateRequiredEnv();
  if (!validation.ok) {
    throw new Error(
      `Missing required environment variables: ${validation.missing.join(", ")}`,
    );
  }
}
