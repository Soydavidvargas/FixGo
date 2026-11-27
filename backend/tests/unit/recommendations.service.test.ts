import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createManualFallbackResult,
  type RecommendationContext,
  type RecommendationProvider,
} from '../../src/modules/recommendations/recommendations.contract.js';
import { createRecommendationService } from '../../src/modules/recommendations/recommendations.service.js';

const plumbing = {
  id: '507f1f77bcf86cd799439011',
  name: 'Plomería',
  slug: 'plomeria',
  description: 'Fugas y grifería',
};

const context: RecommendationContext = {
  userId: 'fixture-client',
  requestId: 'fixture-request',
  timeoutMs: 15_000,
  activeCategories: [plumbing],
};
const input = { description: 'Hay una fuga debajo del lavaplatos' };
const suggestion = {
  categoryId: plumbing.id,
  explanation: 'Texto externo que debe quedar fuera de la respuesta',
  needsClarification: false,
};

afterEach(() => vi.useRealTimers());

describe('recommendation service', () => {
  it('recomienda una categoría activa y entrega una explicación local segura', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>().mockResolvedValue(suggestion);
    const service = createRecommendationService({ provider: { recommend } });

    const result = await service.suggestCategory(input, context);

    expect(result).toMatchObject({ categoryId: plumbing.id, needsClarification: false });
    expect(result.explanation).toContain('Confirma');
    expect(result.explanation).not.toContain(suggestion.explanation);
    expect(recommend).toHaveBeenCalledWith(input.description, [plumbing], expect.any(AbortSignal));
  });

  it('rechaza una descripción vacía antes de invocar al proveedor', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>();
    const service = createRecommendationService({ provider: { recommend } });

    await expect(
      service.suggestCategory({ description: ' '.repeat(10) }, context),
    ).rejects.toThrow();
    expect(recommend).not.toHaveBeenCalled();
  });

  it('minimiza contactos y direcciones de fixture antes de invocar al proveedor', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>().mockResolvedValue(suggestion);
    const service = createRecommendationService({ provider: { recommend } });

    await service.suggestCategory(
      {
        description:
          'Fuga de agua en el lavaplatos. Correo prueba@example.invalid, +57 300 555 0100, Calle 12 # 34-56 Apto 7',
      },
      context,
    );

    const [minimized] = recommend.mock.calls[0] ?? [];
    expect(minimized).toContain('Fuga de agua');
    for (const marker of ['prueba@example.invalid', '300 555 0100', 'Calle 12', 'Apto 7']) {
      expect(minimized).not.toContain(marker);
    }
  });

  it.each([
    {
      label: 'salida ambigua',
      raw: { ...suggestion, categoryId: null, needsClarification: true },
      reason: 'ambiguous',
    },
    {
      label: 'categoría inactiva o desconocida',
      raw: { ...suggestion, categoryId: '507f1f77bcf86cd799439099' },
      reason: 'unknown_category',
    },
    {
      label: 'salida inválida',
      raw: { ...suggestion, categoryId: 123 },
      reason: 'invalid_output',
    },
  ] as const)('ofrece selección manual para $label', async ({ raw, reason }) => {
    const recommend = vi.fn<RecommendationProvider['recommend']>().mockResolvedValue(raw);
    const service = createRecommendationService({ provider: { recommend } });

    await expect(service.suggestCategory(input, context)).resolves.toEqual(
      createManualFallbackResult(reason),
    );
  });

  it('ofrece selección manual cuando no hay proveedor o categorías activas', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>();
    const service = createRecommendationService({ provider: { recommend } });

    await expect(
      service.suggestCategory(input, { ...context, activeCategories: [] }),
    ).resolves.toEqual(createManualFallbackResult('ambiguous'));
    await expect(createRecommendationService({}).suggestCategory(input, context)).resolves.toEqual(
      createManualFallbackResult('provider_error'),
    );
    expect(recommend).not.toHaveBeenCalled();
  });

  it.each([429, 503])('maneja el estado %i del proveedor sin filtrar el error', async (status) => {
    const warn = vi.fn();
    const recommend = vi
      .fn<RecommendationProvider['recommend']>()
      .mockRejectedValue(Object.assign(new Error('detalle externo privado'), { status }));
    const service = createRecommendationService({ provider: { recommend }, logger: { warn } });

    await expect(service.suggestCategory(input, context)).resolves.toEqual(
      createManualFallbackResult('provider_error'),
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      { reason: 'provider_error' },
      'Problema con la recomendación automática',
    );
  });

  it('cierra el presupuesto total a los 15 segundos e ignora una salida tardía', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    let release: (value: unknown) => void = () => undefined;
    const recommend = vi.fn<RecommendationProvider['recommend']>().mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const service = createRecommendationService({ provider: { recommend } });

    const pending = service.suggestCategory(input, { ...context, timeoutMs: 20_000 });
    await vi.advanceTimersByTimeAsync(14_999);
    expect(recommend.mock.calls[0]?.[2].aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    expect(recommend.mock.calls[0]?.[2].aborted).toBe(true);
    await expect(pending).resolves.toEqual(createManualFallbackResult('timeout'));
    release(suggestion);
    await expect(pending).resolves.toEqual(createManualFallbackResult('timeout'));
  });

  it('redacta la dirección completa cuando la letra de la vía está separada', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>().mockResolvedValue(suggestion);
    const service = createRecommendationService({ provider: { recommend } });

    await service.suggestCategory(
      { description: 'Fuga en el lavaplatos. Carrera 12 B # 45–67, Apto 8' },
      context,
    );

    expect(recommend).toHaveBeenCalledExactlyOnceWith(
      'Fuga en el lavaplatos.',
      [plumbing],
      expect.any(AbortSignal),
    );
  });

  it('ofrece selección manual si la minimización solo deja datos descartados', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>();
    const service = createRecommendationService({ provider: { recommend } });

    await expect(
      service.suggestCategory({ description: 'prueba@example.invalid' }, context),
    ).resolves.toEqual(createManualFallbackResult('ambiguous'));
    expect(recommend).not.toHaveBeenCalled();
  });

  it('omite el proveedor cuando otro paso ya consume todo el presupuesto de la ruta', async () => {
    const recommend = vi.fn<RecommendationProvider['recommend']>();
    const service = createRecommendationService({ provider: { recommend } });

    await expect(service.suggestCategory(input, { ...context, timeoutMs: 0 })).resolves.toEqual(
      createManualFallbackResult('timeout'),
    );
    expect(recommend).not.toHaveBeenCalled();
  });

  it('aplica el presupuesto restante de la ruta cuando es menor al límite global', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
    const recommend = vi
      .fn<RecommendationProvider['recommend']>()
      .mockImplementation(() => new Promise(() => undefined));
    const service = createRecommendationService({ provider: { recommend } });

    const result = service.suggestCategory(input, { ...context, timeoutMs: 450 });
    await vi.advanceTimersByTimeAsync(449);
    expect(recommend.mock.calls[0]?.[2].aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);

    await expect(result).resolves.toEqual(createManualFallbackResult('timeout'));
    expect(recommend.mock.calls[0]?.[2].aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
