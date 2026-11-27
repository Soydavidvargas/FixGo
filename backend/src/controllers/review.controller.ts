import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import {
  createReviewForCompletedRequest,
  listPublicTechnicianReviews,
} from '../services/review.service.js';
import type { PaginationQuery } from '../validators/common.validators.js';
import type { CreateReviewInput } from '../validators/request.validators.js';

export const reviewController = {
  create: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        next(new UnauthorizedError());
        return;
      }
      const { id } = res.locals['params'] as { id: string };
      const review = await createReviewForCompletedRequest(
        id,
        req.auth.userId,
        req.body as CreateReviewInput,
      );
      res.status(201).json(review);
    } catch (error) {
      next(error);
    }
  },

  listForTechnician: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = res.locals['params'] as { id: string };
      const query = res.locals['query'] as PaginationQuery;
      const reviews = await listPublicTechnicianReviews(id, query);
      res.status(200).json(reviews);
    } catch (error) {
      next(error);
    }
  },
};
