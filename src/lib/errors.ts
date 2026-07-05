/**
 * Domain-specific error classes for ShipLog.
 *
 * Every failure has a name so callers can decide whether to retry,
 * alert an operator, or surface a message to the user.
 */

export class ShipLogError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class CarrierError extends ShipLogError {
  constructor(
    message: string,
    public readonly carrier: string,
    cause?: unknown,
  ) {
    super(message, 'CARRIER_ERROR', cause);
  }
}

export class ChatError extends ShipLogError {
  constructor(
    message: string,
    public readonly channel: string,
    cause?: unknown,
  ) {
    super(message, 'CHAT_ERROR', cause);
  }
}

export class DatabaseError extends ShipLogError {
  constructor(message: string, cause?: unknown) {
    super(message, 'DATABASE_ERROR', cause);
  }
}

export class ValidationError extends ShipLogError {
  constructor(
    message: string,
    public readonly field?: string,
  ) {
    super(message, 'VALIDATION_ERROR');
  }
}
