import type { Logger } from 'pino';
import {
  AI_INPUT_CONSTRAINTS,
  createManualFallbackResult,
  recommendationInputSchema,
  validateRecommendationOutput,
  type PiiMinimizer,
  type RecommendationProvider,
  type RecommendationService,
} from './recommendations.contract.js';

const EMAIL_PATTERN = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu;
const PHONE_PATTERN = /(?<!\d)(?:\+?57[ .-]*)?(?:\d[ .()-]*){9}\d(?!\d)/gu;
const ADDRESS_PATTERN =
  /\b(?:calle|carrera|avenida|diagonal|transversal|cra\.?|cl\.?|av\.?)\s+\d{1,3}(?:[a-z]|\s+[a-z](?=\s*#|\s+(?:bis|sur|este|oeste|nro\.?|no\.?)\b))?(?:\s+(?:bis|sur|este|oeste))?\s*(?:(?:#|n(?:ro\.?|[.°º])|no\.?)\s*\d{1,3}[a-z]?(?:\s*[-–]\s*\d{1,4}[a-z]?)?)?(?:\s*,?\s*(?:apto\.?|apartamento|piso|casa|interior|torre)\s*[\w-]+)*/giu;

const piiMinimizer: PiiMinimizer = {
  minimize(rawDescription) {
    return rawDescription
      .replace(/\bhttps?:\/\/[^\s]+/giu, ' ')
      .replace(EMAIL_PATTERN, ' ')
      .replace(ADDRESS_PATTERN, ' ')
      .replace(PHONE_PATTERN, ' ')
      .replace(/\s+/gu, ' ')
      .trim();
  },
};

const CATEGORY_EXPLANATION =
  'La descripción coincide con una categoría del catálogo. Confirma la categoría o elige otra.';

export function createRecommendationService({
  provider,
  logger,
}: {
  provider?: RecommendationProvider | undefined;
  logger?: Pick<Logger, 'warn'>;
}): RecommendationService {
  return {
    async suggestCategory(input, context) {
      const deadline =
        performance.now() + Math.min(context.timeoutMs, AI_INPUT_CONSTRAINTS.maxTimeoutMs);
      const { description } = recommendationInputSchema.parse(input);
      const minimizedDescription = piiMinimizer.minimize(description);
      if (
        minimizedDescription.length < AI_INPUT_CONSTRAINTS.minLength ||
        context.activeCategories.length === 0
      ) {
        return createManualFallbackResult('ambiguous');
      }
      if (!provider) return createManualFallbackResult('provider_error');

      const timeRemaining = deadline - performance.now();
      if (timeRemaining <= 0) return createManualFallbackResult('timeout');
      const abort = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const timeout = new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            abort.abort();
            reject(new Error('Tiempo de recomendación agotado'));
          }, timeRemaining);
        });
        const raw = await Promise.race([
          timeout,
          provider.recommend(minimizedDescription, context.activeCategories, abort.signal),
        ]);
        if (performance.now() >= deadline) {
          abort.abort();
          return createManualFallbackResult('timeout');
        }

        const result = validateRecommendationOutput(
          raw,
          context.activeCategories.map(({ id }) => id),
        );
        return result.categoryId === null
          ? result
          : { ...result, explanation: CATEGORY_EXPLANATION };
      } catch {
        const reason =
          abort.signal.aborted || performance.now() >= deadline ? 'timeout' : 'provider_error';
        logger?.warn({ reason }, 'Problema con la recomendación automática');
        return createManualFallbackResult(reason);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
