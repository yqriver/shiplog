/**
 * Structured JSON logger with trace IDs.
 *
 * In production, these lines are consumed by a log aggregator.
 * In tests, the transport is stubbed.
 */

export interface LogContext {
  traceId?: string;
  [key: string]: unknown;
}

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const isTest = process.env.NODE_ENV === 'test';

function log(level: LogLevel, message: string, context: LogContext = {}): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...context,
  };

  if (isTest) {
    // Tests capture logs via spies.
    return;
  }

  console.log(JSON.stringify(entry));
}

export const logger = {
  debug: (message: string, context?: LogContext) => log('debug', message, context),
  info: (message: string, context?: LogContext) => log('info', message, context),
  warn: (message: string, context?: LogContext) => log('warn', message, context),
  error: (message: string, context?: LogContext) => log('error', message, context),
};
