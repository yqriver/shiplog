import "@testing-library/jest-dom";
import { vi } from "vitest";

process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://shiplog:shiplog@localhost:5432/shiplog";
process.env.FOUNDER_USERNAME = process.env.FOUNDER_USERNAME || "admin";
process.env.FOUNDER_PASSWORD = process.env.FOUNDER_PASSWORD || "password";
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET ||
  "this-is-a-32-char-min-session-secret-key";

// Deterministic UUIDs for tests
vi.mock("uuid", () => ({
  v4: () => "test-uuid-0001",
}));
