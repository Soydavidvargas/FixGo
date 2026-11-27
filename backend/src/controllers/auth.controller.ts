import type { NextFunction, Request, Response } from 'express';
import type { AppEnv } from '../config/env.js';
import {
  buildSessionCookieOptions,
  loginUser,
  logoutSession,
  registerUser,
  SESSION_COOKIE_NAME,
} from '../services/auth.service.js';
import type { LoginInput, RegisterInput } from '../validators/auth.validators.js';

export function createAuthController(
  env: Pick<AppEnv, 'JWT_SECRET' | 'SESSION_TTL_SECONDS' | 'NODE_ENV'>,
) {
  return {
    register: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const user = await registerUser(req.body as RegisterInput);
        res.status(201).json(user);
      } catch (error) {
        next(error);
      }
    },

    login: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const { user, token, cookieOptions } = await loginUser(req.body as LoginInput, env);
        res.cookie(SESSION_COOKIE_NAME, token, cookieOptions);
        res.status(200).json(user);
      } catch (error) {
        next(error);
      }
    },

    logout: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (req.auth) {
          await logoutSession(req.auth.jti);
        }
        const cookieOptions = buildSessionCookieOptions(env);
        res.clearCookie(SESSION_COOKIE_NAME, {
          httpOnly: cookieOptions.httpOnly,
          secure: cookieOptions.secure,
          sameSite: cookieOptions.sameSite,
          path: cookieOptions.path,
        });
        res.status(204).send();
      } catch (error) {
        next(error);
      }
    },
  };
}
