import { Router, type Request } from 'express';
import type { RecommendationsMountDeps } from '../../app.js';
import { UnauthorizedError } from '../../errors/AppError.js';
import { createGeminiProvider } from './gemini.provider.js';
import {
  AI_INPUT_CONSTRAINTS,
  createManualFallbackResult,
  recommendationInputSchema,
  type RecommendationOutput,
} from './recommendations.contract.js';
import { createRecommendationService } from './recommendations.service.js';

export function createRecommendationsRouter(deps: RecommendationsMountDeps): Router {
  const router = Router();
  const provider = deps.env.GEMINI_ENABLED
    ? createGeminiProvider({
        apiKey: deps.env.GEMINI_API_KEY,
        model: deps.env.GEMINI_MODEL,
      })
    : undefined;
  const service = createRecommendationService({ provider, logger: deps.logger });
  const budgetMs = Math.min(deps.env.AI_TIMEOUT_MS, AI_INPUT_CONSTRAINTS.maxTimeoutMs);

  router.post<
    Request['params'],
    RecommendationOutput,
    unknown,
    Request['query'],
    { deadline: number }
  >(
    '/recommendations',
    (_req, res, next) => {
      res.locals.deadline = performance.now() + budgetMs;
      next();
    },
    deps.requireAuth,
    deps.requireClientRole,
    deps.aiRateLimiter,
    async (req, res) => {
      if (!req.auth) throw new UnauthorizedError('Autenticación requerida', 'UNAUTHORIZED');

      const input = recommendationInputSchema.parse(req.body);
      const { deadline } = res.locals;
      const timeoutResult = createManualFallbackResult('timeout');
      const userId = req.auth.userId;
      const remaining = deadline - performance.now();
      if (remaining <= 0) {
        res.status(200).json(timeoutResult);
        return;
      }

      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const timeout = new Promise<RecommendationOutput>((resolve) => {
          timer = setTimeout(() => resolve(timeoutResult), remaining);
        });
        const recommend = async (): Promise<RecommendationOutput> => {
          const activeCategories = await deps.getActiveCategories();
          const timeoutMs = deadline - performance.now();
          if (timeoutMs <= 0) return timeoutResult;

          const result = await service.suggestCategory(input, {
            userId,
            requestId: req.requestId,
            timeoutMs,
            activeCategories,
          });
          if (result.categoryId === null) return result;
          if (performance.now() >= deadline) return timeoutResult;

          const currentCategories = await deps.getActiveCategories();
          return currentCategories.some(({ id }) => id === result.categoryId)
            ? result
            : createManualFallbackResult('unknown_category');
        };

        const result = await Promise.race([timeout, recommend()]);
        res.status(200).json(performance.now() >= deadline ? timeoutResult : result);
      } finally {
        clearTimeout(timer);
      }
    },
  );

  return router;
}
