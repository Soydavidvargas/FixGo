import type { NextFunction, Request, Response } from 'express';
import {
  getPublicTechnicianById,
  listActiveCategories,
  listActiveServices,
  searchPublicTechnicians,
} from '../services/catalog.service.js';
import type { ServicesQuery, TechniciansSearchQuery } from '../validators/profile.validators.js';

export const catalogController = {
  getCategories: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const categories = await listActiveCategories();
      res.status(200).json(categories);
    } catch (error) {
      next(error);
    }
  },

  getServices: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = res.locals['query'] as ServicesQuery;
      const services = await listActiveServices(query.categoryId);
      res.status(200).json(services);
    } catch (error) {
      next(error);
    }
  },

  getTechnicians: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = res.locals['query'] as TechniciansSearchQuery;
      const technicians = await searchPublicTechnicians(query);
      res.status(200).json(technicians);
    } catch (error) {
      next(error);
    }
  },

  getTechnicianById: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = res.locals['params'] as { id: string };
      const technician = await getPublicTechnicianById(id);
      res.status(200).json(technician);
    } catch (error) {
      next(error);
    }
  },
};
