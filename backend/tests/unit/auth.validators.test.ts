import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from '../../src/validators/auth.validators.js';

describe('auth.validators', () => {
  describe('registerSchema', () => {
    it('normalizes email and accepts CLIENT or TECHNICIAN with consent true', () => {
      const parsed = registerSchema.parse({
        name: '  Camila Rojas  ',
        email: '  Camila.Rojas@Example.COM ',
        password: 'ClaveSegura1234',
        role: 'CLIENT',
        consent: true,
      });

      expect(parsed).toEqual({
        name: 'Camila Rojas',
        email: 'camila.rojas@example.com',
        password: 'ClaveSegura1234',
        role: 'CLIENT',
        consent: true,
      });
    });

    it('rejects public registration with ADMIN role (RN-002)', () => {
      expect(() =>
        registerSchema.parse({
          name: 'Admin Intento',
          email: 'admin@example.com',
          password: 'ClaveSegura1234',
          role: 'ADMIN',
          consent: true,
        }),
      ).toThrow();
    });

    it('rejects missing or false consent (RNF-013)', () => {
      expect(() =>
        registerSchema.parse({
          name: 'Camila Rojas',
          email: 'camila@example.com',
          password: 'ClaveSegura1234',
          role: 'TECHNICIAN',
          consent: false,
        }),
      ).toThrow();
    });

    it('rejects passwords exceeding 72 UTF-8 bytes even if character length <= 72 (OAS-04)', () => {
      // 40 two-byte characters ('á') = 40 UTF-16 length (<= 72), 80 UTF-8 bytes (> 72)
      const multibytePassword = 'á'.repeat(40);
      expect(multibytePassword.length).toBe(40);
      expect(Buffer.byteLength(multibytePassword, 'utf8')).toBe(80);

      expect(() =>
        registerSchema.parse({
          name: 'Usuario Multibyte',
          email: 'multi@example.com',
          password: multibytePassword,
          role: 'CLIENT',
          consent: true,
        }),
      ).toThrow(/72 bytes/i);
    });

    it('rejects extra unknown fields', () => {
      expect(() =>
        registerSchema.parse({
          name: 'Camila Rojas',
          email: 'camila@example.com',
          password: 'ClaveSegura1234',
          role: 'CLIENT',
          consent: true,
          active: false,
        }),
      ).toThrow();
    });
  });

  describe('loginSchema', () => {
    it('normalizes email and rejects passwords > 72 UTF-8 bytes', () => {
      const valid = loginSchema.parse({
        email: '  USER@Example.COM ',
        password: 'ClaveSegura1234',
      });
      expect(valid.email).toBe('user@example.com');

      expect(() =>
        loginSchema.parse({
          email: 'user@example.com',
          password: 'a'.repeat(73),
        }),
      ).toThrow(/72 bytes/i);
    });
  });
});
