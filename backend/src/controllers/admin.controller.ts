import type { NextFunction, Request, Response } from 'express';
import {
  createCategoryAdmin,
  createServiceAdmin,
  getAdminMetrics,
  listAdminRequests,
  listAllCategoriesAdmin,
  listAllServicesAdmin,
  listUsersAdmin,
  setUserActiveAdmin,
  updateCategoryAdmin,
  updateServiceAdmin,
} from '../services/admin.service.js';
import type {
  ActiveInput,
  AdminRequestsQuery,
  CategoryInput,
  ServiceInput,
} from '../validators/admin.validators.js';
import type { PaginationQuery } from '../validators/common.validators.js';

export const adminController = {
  getCategories: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await listAllCategoriesAdmin());
    } catch (error) {
      next(error);
    }
  },

  createCategory: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await createCategoryAdmin(req.body as CategoryInput);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  updateCategory: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = res.locals['params'] as { id: string };
      const updated = await updateCategoryAdmin(id, req.body as CategoryInput);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  },

  getServices: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await listAllServicesAdmin());
    } catch (error) {
      next(error);
    }
  },

  createService: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const created = await createServiceAdmin(req.body as ServiceInput);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  },

  updateService: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = res.locals['params'] as { id: string };
      const updated = await updateServiceAdmin(id, req.body as ServiceInput);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  },

  getUsers: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = res.locals['query'] as PaginationQuery;
      res.status(200).json(await listUsersAdmin(query));
    } catch (error) {
      next(error);
    }
  },

  setUserActive: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = res.locals['params'] as { id: string };
      const { active } = req.body as ActiveInput;
      res.status(200).json(await setUserActiveAdmin(id, active));
    } catch (error) {
      next(error);
    }
  },

  getMetrics: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await getAdminMetrics());
    } catch (error) {
      next(error);
    }
  },

  getRequests: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = res.locals['query'] as AdminRequestsQuery;
      res.status(200).json(await listAdminRequests(query));
    } catch (error) {
      next(error);
    }
  },
};
