import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import {
  createServiceRequest,
  getRequestByIdForActor,
  listRequestsForActor,
  transitionRequestStatus,
} from '../services/request.service.js';
import type {
  CreateRequestInput,
  ListRequestsQuery,
  UpdateStatusInput,
} from '../validators/request.validators.js';
import { idempotencyKeySchema } from '../validators/request.validators.js';

export const requestController = {
  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const key = idempotencyKeySchema.parse(req.get('Idempotency-Key'));
      const created = await createServiceRequest(
        req.auth.userId,
        req.body as CreateRequestInput,
        key,
      );
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  list: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const query = res.locals['query'] as ListRequestsQuery;
      const items = await listRequestsForActor(req.auth, query);
      res.status(200).json(items);
    } catch (error) {
      next(error);
    }
  },

  getById: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const { id } = res.locals['params'] as { id: string };
      const item = await getRequestByIdForActor(id, req.auth);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  },

  updateStatus: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const { id } = res.locals['params'] as { id: string };
      const { status } = req.body as UpdateStatusInput;
      const updated = await transitionRequestStatus(id, status, req.auth);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  },
};
