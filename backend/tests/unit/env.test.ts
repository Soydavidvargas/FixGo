import { describe, expect, it } from 'vitest';
import { parseEnv } from '../../src/config/env.js';

const VALID_BASE_ENV = {
  NODE_ENV: 'test',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/fixgo_test',
  JWT_SECRET: 'super_secret_test_key_with_at_least_32_characters',
  APP_ORIGIN: 'http://localhost:5173',
};

describe('parseEnv', () => {
  it('parses valid environment variables with defaults', () => {
    const env = parseEnv(VALID_BASE_ENV);

    expect(env.NODE_ENV).toBe('test');
    expect(env.PORT).toBe(3000);
    expect(env.SESSION_TTL_SECONDS).toBe(3600);
    expect(env.AI_TIMEOUT_MS).toBe(15000);
    expect(env.APP_ORIGIN).toBe('http://localhost:5173');
    expect(env.LOG_LEVEL).toBe('silent');
  });

  it('rejects JWT_SECRET shorter than 32 characters', () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        JWT_SECRET: 'too_short_secret',
      }),
    ).toThrow(/JWT_SECRET/i);
  });

  it('rejects placeholder JWT_SECRET in production', () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        NODE_ENV: 'production',
        JWT_SECRET: 'REPLACE_WITH_RANDOM_32_BYTES_OR_MORE',
      }),
    ).toThrow(/JWT_SECRET/i);
  });

  it('rejects AI_TIMEOUT_MS greater than 15000 ms (RNF-008)', () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        AI_TIMEOUT_MS: '15001',
      }),
    ).toThrow(/AI_TIMEOUT_MS/i);
  });

  it('rejects invalid MONGODB_URI protocol', () => {
    expect(() =>
      parseEnv({
        ...VALID_BASE_ENV,
        MONGODB_URI: 'http://localhost:27017/fixgo',
      }),
    ).toThrow(/MONGODB_URI/i);
  });

  it('accepts mongodb+srv URI', () => {
    const env = parseEnv({
      ...VALID_BASE_ENV,
      MONGODB_URI: 'mongodb+srv://cluster0.example.mongodb.net/fixgo',
    });

    expect(env.MONGODB_URI).toBe('mongodb+srv://cluster0.example.mongodb.net/fixgo');
    expect(env.ENABLE_SWAGGER).toBe(true);
  });

  it('disables ENABLE_SWAGGER by default in production unless explicitly enabled (SEC-05)', () => {
    const prodDefault = parseEnv({
      ...VALID_BASE_ENV,
      NODE_ENV: 'production',
    });
    expect(prodDefault.ENABLE_SWAGGER).toBe(false);

    const prodEnabled = parseEnv({
      ...VALID_BASE_ENV,
      NODE_ENV: 'production',
      ENABLE_SWAGGER: 'true',
    });
    expect(prodEnabled.ENABLE_SWAGGER).toBe(true);
  });

  it('defaults GEMINI_ENABLED to false without API key and honors explicit GEMINI_ENABLED=false', () => {
    const noKey = parseEnv(VALID_BASE_ENV);
    expect(noKey.GEMINI_ENABLED).toBe(false);

    const disabledWithKey = parseEnv({
      ...VALID_BASE_ENV,
      GEMINI_ENABLED: 'false',
      GEMINI_API_KEY: 'synthetic-key-ignored-when-disabled',
      GEMINI_MODEL: 'gemini-3.1-flash-lite',
    });
    expect(disabledWithKey.GEMINI_ENABLED).toBe(false);

    const implicitEnabled = parseEnv({
      ...VALID_BASE_ENV,
      GEMINI_API_KEY: 'synthetic-key-enabled',
      GEMINI_MODEL: 'gemini-3.1-flash-lite',
    });
    expect(implicitEnabled.GEMINI_ENABLED).toBe(true);
  });
});
