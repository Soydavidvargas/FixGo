import { z } from 'zod';

/**
 * Integration contract for the AI category recommendation module (owned by Codex).
 * Aligns strictly with SRS RF-010..RF-012, RNF-008, RN-011, TRD section 06, and OpenAPI AIInput/AIResult.
 */
export const AI_INPUT_CONSTRAINTS = {
  minLength: 10,
  maxLength: 1000,
  maxTimeoutMs: 15_000,
} as const;

export const recommendationInputSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(AI_INPUT_CONSTRAINTS.minLength, 'La descripción debe tener al menos 10 caracteres')
      .max(AI_INPUT_CONSTRAINTS.maxLength, 'La descripción no puede superar 1000 caracteres'),
  })
  .strict();

export const recommendationOutputSchema = z
  .object({
    categoryId: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/)
      .nullable(),
    explanation: z.string().min(1).max(1000),
    needsClarification: z.boolean(),
  })
  .strict();

export type RecommendationInput = z.infer<typeof recommendationInputSchema>;
export type RecommendationOutput = z.infer<typeof recommendationOutputSchema>;

export interface ActiveCategorySummary {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface RecommendationContext {
  requestId: string;
  userId: string;
  timeoutMs: number;
  activeCategories: readonly ActiveCategorySummary[];
}

export type RecommendationFallbackReason =
  'timeout' | 'provider_error' | 'invalid_output' | 'unknown_category' | 'ambiguous';

export interface PiiMinimizer {
  /**
   * Filters detectable emails, phone numbers, and street addresses before sending text to Gemini.
   * Never promises perfect anonymization (TRD 06).
   */
  minimize(rawDescription: string): string;
}

export interface RecommendationProvider {
  /**
   * Calls Gemini exclusively from the server within the provided AbortSignal / timeoutMs budget.
   * Must not retry beyond the 15s total ceiling.
   */
  recommend(
    minimizedDescription: string,
    activeCategories: readonly ActiveCategorySummary[],
    signal: AbortSignal,
  ): Promise<unknown>;
}

export interface RecommendationService {
  /**
   * Validates input, minimizes PII, calls provider within timeoutMs, validates output against
   * activeCategories, and returns a safe manual fallback on failure (categoryId: null).
   */
  suggestCategory(
    input: RecommendationInput,
    context: RecommendationContext,
  ): Promise<RecommendationOutput>;
}

const FALLBACK_MESSAGES: Record<RecommendationFallbackReason, string> = {
  timeout:
    'La recomendación automática superó el tiempo máximo de espera. Por favor selecciona una categoría manualmente.',
  provider_error:
    'El asistente de recomendación no está disponible en este momento. Por favor selecciona una categoría manualmente.',
  invalid_output:
    'No fue posible interpretar la recomendación automática. Por favor selecciona una categoría manualmente.',
  unknown_category:
    'La categoría sugerida no coincide con el catálogo activo. Por favor selecciona una categoría manualmente.',
  ambiguous:
    'La descripción no es suficiente para sugerir una categoría única. Puedes aclararla o elegir una categoría manualmente.',
};

/**
 * Produces a valid OpenAPI AIResult prompting manual category selection (RF-012, RNF-008).
 */
export function createManualFallbackResult(
  reason: RecommendationFallbackReason,
): RecommendationOutput {
  return {
    categoryId: null,
    explanation: FALLBACK_MESSAGES[reason],
    needsClarification: true,
  };
}

/**
 * Validates raw provider output against AIResult schema and active catalog IDs.
 * Converts invalid schemas, inconsistent results, or unknown IDs into manual fallback.
 */
export function validateRecommendationOutput(
  raw: unknown,
  activeCategoryIds: readonly string[],
): RecommendationOutput {
  const parsed = recommendationOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return createManualFallbackResult('invalid_output');
  }

  const { categoryId, needsClarification } = parsed.data;
  if (needsClarification !== (categoryId === null)) {
    return createManualFallbackResult('ambiguous');
  }
  if (categoryId !== null && !activeCategoryIds.includes(categoryId)) {
    return createManualFallbackResult('unknown_category');
  }

  return parsed.data;
}
