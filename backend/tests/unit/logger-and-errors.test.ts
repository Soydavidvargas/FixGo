import { PassThrough } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { createLogger } from '../../src/config/logger.js';
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../../src/errors/AppError.js';

describe('AppError hierarchy', () => {
  it('constructs standard HTTP operational errors', () => {
    const errors = [
      new BadRequestError('Datos inválidos'),
      new UnauthorizedError('Sesión inválida'),
      new ForbiddenError('Acceso denegado'),
      new NotFoundError('No encontrado'),
      new ConflictError('Conflicto de estado'),
      new TooManyRequestsError('Demasiadas solicitudes'),
      new InternalServerError('Error interno'),
    ];

    expect(errors.map((e) => e.statusCode)).toEqual([400, 401, 403, 404, 409, 429, 500]);
    expect(errors.every((e) => e instanceof AppError && e.isOperational)).toBe(true);
  });
});

describe('createLogger PII & secret redaction', () => {
  it('redacts sensitive fields including password, address, description, authorization, and cookie', () => {
    const chunks: string[] = [];
    const destination = new PassThrough();
    destination.on('data', (chunk: Buffer) => {
      chunks.push(chunk.toString('utf8'));
    });

    const logger = createLogger({ level: 'info', env: 'test', destination });

    logger.info(
      {
        password: 'MySecretPassword123!',
        passwordHash: '$2b$12$hashedvalue',
        address: 'Calle 123 # 45-67 Apto 201',
        description: 'Necesito arreglar fuga en mi casa con teléfono 3001234567',
        req: {
          headers: {
            authorization: 'Bearer secret-token',
            cookie: 'fixgo_session=jwt-secret',
          },
        },
        body: {
          password: 'BodyPassword123!',
          location: {
            address: 'Carrera 7 # 10-20',
          },
          description: 'Descripción confidencial del usuario',
        },
        safeField: 'visible-diagnostic-id',
      },
      'audit log test',
    );

    const output = chunks.join('');
    expect(output).toContain('visible-diagnostic-id');
    expect(output).toContain('[REDACTED]');
    expect(output).not.toContain('MySecretPassword123!');
    expect(output).not.toContain('$2b$12$hashedvalue');
    expect(output).not.toContain('Calle 123 # 45-67 Apto 201');
    expect(output).not.toContain('3001234567');
    expect(output).not.toContain('Bearer secret-token');
    expect(output).not.toContain('fixgo_session=jwt-secret');
    expect(output).not.toContain('BodyPassword123!');
    expect(output).not.toContain('Carrera 7 # 10-20');
    expect(output).not.toContain('Descripción confidencial del usuario');
  });
});
