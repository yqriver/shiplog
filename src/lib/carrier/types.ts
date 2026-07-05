/**
 * Normalized carrier event returned by every adapter.
 *
 * Adapters translate carrier-specific payloads into this shape
 * so the rest of ShipLog can work with one consistent model.
 */
export interface CarrierEvent {
  /** Carrier-scoped event identifier, if provided. */
  rawEventId?: string;
  /** Machine-readable status code from the carrier. */
  statusCode?: string;
  /** Human-readable status description. */
  statusDescription?: string;
  /** Location where the event occurred. */
  location?: string;
  /** When the carrier reported the event. */
  occurredAt: Date;
}

/**
 * Adapter contract for every supported carrier.
 */
export interface CarrierAdapter {
  readonly carrier: string;
  normalize(raw: unknown): CarrierEvent[];
}
