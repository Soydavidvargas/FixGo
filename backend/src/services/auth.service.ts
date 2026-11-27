import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import type { AppEnv } from '../config/env.js';
import { ConflictError, UnauthorizedError } from '../errors/AppError.js';
import { SessionModel } from '../models/session.model.js';
import { toUserDto, UserModel, type UserDto } from '../models/user.model.js';
import type { AuthContext, UserRole } from '../types/express.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validators.js';

export const BCRYPT_COST = 12;
export const SESSION_COOKIE_NAME = 'fixgo_session';

interface JwtPayloadClaims {
  sub: string;
  jti: string;
  role: UserRole;
}

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

/**
 * Hashes a plain password using bcryptjs with cost factor 12 (RNF-001, TRD 03).
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

/**
 * Builds HttpOnly session cookie attributes matching TRD 03 and OpenAPI Set-Cookie spec.
 */
export function buildSessionCookieOptions(
  env: Pick<AppEnv, 'NODE_ENV' | 'SESSION_TTL_SECONDS'>,
): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: env.SESSION_TTL_SECONDS * 1000,
    path: '/',
  };
}

/**
 * Registers a public CLIENT or TECHNICIAN account with normalized unique email (RF-001, RN-001, RN-002).
 */
export async function registerUser(input: RegisterInput): Promise<UserDto> {
  const passwordHash = await hashPassword(input.password);
  try {
    const created = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      active: true,
      consentAt: new Date(),
    });
    return toUserDto(created);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new ConflictError('El correo electrónico ya está registrado', 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

/**
 * Verifies credentials for an active user, persists a revocable MongoDB session, and signs a JWT (RF-002).
 */
export async function loginUser(
  input: LoginInput,
  env: Pick<AppEnv, 'JWT_SECRET' | 'SESSION_TTL_SECONDS' | 'NODE_ENV'>,
): Promise<{ user: UserDto; token: string; cookieOptions: CookieOptions }> {
  const userDoc = await UserModel.findOne({ email: input.email }).select('+passwordHash');
  if (!userDoc) {
    throw new UnauthorizedError('Credenciales inválidas', 'INVALID_CREDENTIALS');
  }

  const passwordValid = await bcrypt.compare(input.password, userDoc.passwordHash);
  if (!passwordValid) {
    throw new UnauthorizedError('Credenciales inválidas', 'INVALID_CREDENTIALS');
  }

  if (!userDoc.active) {
    throw new UnauthorizedError('La cuenta de usuario está desactivada', 'ACCOUNT_INACTIVE');
  }

  const jti = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_SECONDS * 1000);

  await SessionModel.create({
    jti,
    userId: userDoc._id,
    expiresAt,
  });

  const payload: JwtPayloadClaims = {
    sub: userDoc._id.toString(),
    jti,
    role: userDoc.role,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.SESSION_TTL_SECONDS,
  });

  return {
    user: toUserDto(userDoc),
    token,
    cookieOptions: buildSessionCookieOptions(env),
  };
}

/**
 * Revokes a session by jti in MongoDB (RF-023).
 */
export async function logoutSession(jti: string): Promise<void> {
  await SessionModel.deleteOne({ jti });
}

/**
 * Revokes all active sessions belonging to a user (e.g., when deactivated by ADMIN).
 */
export async function revokeAllUserSessions(userId: string): Promise<void> {
  await SessionModel.deleteMany({ userId });
}

/**
 * Verifies JWT signature, active unrevoked session in MongoDB, and active user status (RN-015, TRD 03).
 */
export async function verifyActiveSession(token: string, jwtSecret: string): Promise<AuthContext> {
  let decoded: unknown;
  try {
    decoded = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new UnauthorizedError('Sesión inválida o expirada', 'INVALID_SESSION');
  }

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    !('sub' in decoded) ||
    !('jti' in decoded) ||
    typeof (decoded as { sub?: unknown }).sub !== 'string' ||
    typeof (decoded as { jti?: unknown }).jti !== 'string'
  ) {
    throw new UnauthorizedError('Token de sesión inválido', 'INVALID_SESSION');
  }

  const { sub: userId, jti } = decoded as { sub: string; jti: string };

  const session = await SessionModel.findOne({
    jti,
    userId,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (!session) {
    throw new UnauthorizedError('Sesión revocada o expirada', 'SESSION_REVOKED');
  }

  const user = await UserModel.findById(userId).lean();
  if (!user || !user.active) {
    throw new UnauthorizedError('Usuario inactivo o no autorizado', 'ACCOUNT_INACTIVE');
  }

  return {
    userId: user._id.toString(),
    role: user.role,
    jti,
    name: user.name,
    email: user.email,
  };
}
