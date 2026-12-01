import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino';

/**
 * Paths redacted from all structured logs to protect secrets and PII (RNF-005, RNF-013, TRD 03/10).
 */
export const REDACTED_PATHS: readonly string[] = [
  'password',
  'passwordHash',
  'token',
  'jwt',
  'secret',
  'apiKey',
  'geminiApiKey',
  'address',
  'description',
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["idempotency-key"]',
  'res.headers["set-cookie"]',
  'headers.authorization',
  'headers.cookie',
  'headers["idempotency-key"]',
  'idempotencyKey',
  'idempotencyKeyDigest',
  'idempotencyFingerprint',
  'body.password',
  'body.passwordHash',
  'body.address',
  'body.description',
  'body.location',
  'body.location.address',
  'location.address',
];

export interface CreateLoggerOptions {
  level: string;
  env: 'development' | 'test' | 'production';
  destination?: DestinationStream;
}

/**
 * Creates a structured Pino logger with PII and secret redaction enabled.
 */
export function createLogger(options: CreateLoggerOptions): Logger {
  const pinoOptions: LoggerOptions = {
    level: options.level,
    base: {
      service: 'fixgo-backend',
      env: options.env,
    },
    redact: {
      paths: [...REDACTED_PATHS],
      censor: '[REDACTED]',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  };

  return options.destination ? pino(pinoOptions, options.destination) : pino(pinoOptions);
}
