import { describe, expect, it } from 'vitest';
import {
  AI_INPUT_CONSTRAINTS,
  createManualFallbackResult,
  recommendationInputSchema,
  recommendationOutputSchema,
  validateRecommendationOutput,
} from '../../src/modules/recommendations/recommendations.contract.js';

describe('recommendations.contract', () => {
  const activeCategoryIds = ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'];

  describe('recommendationInputSchema', () => {
    it('accepts valid description between 10 and 1000 chars', () => {
      const parsed = recommendationInputSchema.parse({
        description: 'Tengo una fuga de agua debajo del lavaplatos en la cocina.',
      });
      expect(parsed.description).toContain('fuga de agua');
    });

    it('rejects description shorter than minimum length', () => {
      expect(AI_INPUT_CONSTRAINTS.minLength).toBe(10);
      expect(() => recommendationInputSchema.parse({ description: 'corta' })).toThrow();
    });

    it('rejects description exceeding 1000 characters', () => {
      expect(AI_INPUT_CONSTRAINTS.maxLength).toBe(1000);
      expect(() => recommendationInputSchema.parse({ description: 'a'.repeat(1001) })).toThrow();
    });

    it('rejects additional unknown properties', () => {
      expect(() =>
        recommendationInputSchema.parse({
          description: 'Problema eléctrico en la sala principal',
          extraField: 'unexpected',
        }),
      ).toThrow();
    });
  });

  describe('validateRecommendationOutput', () => {
    it('accepts valid output when categoryId belongs to active catalog', () => {
      const result = validateRecommendationOutput(
        {
          categoryId: '507f1f77bcf86cd799439011',
          explanation: 'La descripción corresponde a un problema de plomería doméstica.',
          needsClarification: false,
        },
        activeCategoryIds,
      );

      expect(result).toEqual({
        categoryId: '507f1f77bcf86cd799439011',
        explanation: 'La descripción corresponde a un problema de plomería doméstica.',
        needsClarification: false,
      });
    });

    it('accepts null categoryId when clarification is needed', () => {
      const result = validateRecommendationOutput(
        {
          categoryId: null,
          explanation: 'No se pudo identificar la categoría con claridad. Selecciona manualmente.',
          needsClarification: true,
        },
        activeCategoryIds,
      );

      expect(result.categoryId).toBeNull();
      expect(result.needsClarification).toBe(true);
    });

    it.each([
      { categoryId: '507f1f77bcf86cd799439011', needsClarification: true },
      { categoryId: null, needsClarification: false },
    ])('uses manual selection when category and clarification disagree', (raw) => {
      const result = validateRecommendationOutput(
        { ...raw, explanation: 'Esta explicación no debe conservarse.' },
        activeCategoryIds,
      );

      expect(result).toEqual(createManualFallbackResult('ambiguous'));
    });

    it('falls back to manual selection when categoryId is not in active catalog', () => {
      const result = validateRecommendationOutput(
        {
          categoryId: '507f1f77bcf86cd799439099',
          explanation: 'Categoría inventada por el modelo',
          needsClarification: false,
        },
        activeCategoryIds,
      );

      expect(result.categoryId).toBeNull();
      expect(result.needsClarification).toBe(true);
      expect(() => recommendationOutputSchema.parse(result)).not.toThrow();
    });

    it('falls back to manual selection when raw payload violates schema', () => {
      const result = validateRecommendationOutput(
        { categoryId: 123, unexpected: true },
        activeCategoryIds,
      );

      expect(result.categoryId).toBeNull();
      expect(result.needsClarification).toBe(true);
      expect(result.explanation.length).toBeGreaterThan(0);
    });
  });

  describe('createManualFallbackResult', () => {
    it('creates valid manual fallback output for timeout and provider errors', () => {
      const timeoutResult = createManualFallbackResult('timeout');
      const errorResult = createManualFallbackResult('provider_error');

      expect(recommendationOutputSchema.parse(timeoutResult)).toEqual(timeoutResult);
      expect(recommendationOutputSchema.parse(errorResult)).toEqual(errorResult);
      expect(timeoutResult.categoryId).toBeNull();
      expect(timeoutResult.needsClarification).toBe(true);
      expect(errorResult.categoryId).toBeNull();
      expect(errorResult.needsClarification).toBe(true);
    });
  });
});
