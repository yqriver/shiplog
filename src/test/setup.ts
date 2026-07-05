import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Deterministic UUIDs for tests
vi.mock('uuid', () => ({
  v4: () => 'test-uuid-0001',
}));
