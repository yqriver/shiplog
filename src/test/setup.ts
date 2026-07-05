import "@testing-library/jest-dom";
import { vi } from "vitest";

process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://shiplog:shiplog@localhost:5432/shiplog";

// Deterministic UUIDs for tests
vi.mock("uuid", () => ({
  v4: () => "test-uuid-0001",
}));
