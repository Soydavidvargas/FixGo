import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import {
  getOwnProfile,
  getOwnTechnicianProfile,
  updateOwnProfile,
  upsertOwnTechnicianProfile,
} from '../services/profile.service.js';
import type {
  ProfileUpdateInput,
  TechnicianUpdateInput,
} from '../validators/profile.validators.js';

export const profileController = {
  getMe: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const user = await getOwnProfile(req.auth.userId);
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  },

  patchMe: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const user = await updateOwnProfile(req.auth.userId, req.body as ProfileUpdateInput);
      res.status(200).json(user);
    } catch (error) {
      next(error);
    }
  },

  getTechnicianMe: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const technician = await getOwnTechnicianProfile(req.auth.userId);
      res.status(200).json(technician);
    } catch (error) {
      next(error);
    }
  },

  putTechnicianMe: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const technician = await upsertOwnTechnicianProfile(
        req.auth.userId,
        req.body as TechnicianUpdateInput,
      );
      res.status(200).json(technician);
    } catch (error) {
      next(error);
    }
  },
};
