import { describe, expect, it, vi } from 'vitest';
import { ApiFailure, createApiClient } from '@/lib/apiClient';

const json = (body: unknown, status = 200) => Response.json(body, { status });

describe('cliente HTTP de FixGo', () => {
  it('envía credenciales y conserva los ceros DIVIPOLA, sin serializar filtros vacíos', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(json([]));
    const client = createApiClient('/api/v1', send);
    await client.request('/technicians', {
      query: { departmentCode: '05', municipalityCode: '05001', categoryId: '', page: 1 },
      decode: (data) => data,
    });
    expect(send).toHaveBeenCalledWith(
      '/api/v1/technicians?departmentCode=05&municipalityCode=05001&page=1',
      expect.objectContaining({
        credentials: 'include',
        method: 'GET',
        body: undefined,
      }),
    );
    expect(new Headers(send.mock.calls[0]?.[1]?.headers).has('Content-Type')).toBe(false);
  });

  it('serializa JSON y resuelve una respuesta 204 sin leer el cuerpo', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    const client = createApiClient('/api/v1', send);
    const result = await client.request('/example', {
      method: 'POST',
      body: { a: true },
      decode: (value) => value,
    });
    expect(result).toBeUndefined();
    expect(send.mock.calls[0]?.[1]?.body).toBe('{"a":true}');
    expect(new Headers(send.mock.calls[0]?.[1]?.headers).get('Content-Type')).toBe(
      'application/json',
    );
  });

  it.each([400, 401, 403, 404, 409, 413, 429, 500])(
    'conserva el estado HTTP %i con el error normalizado',
    async (status) => {
      const send = vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          json({ code: 'API_ERROR', message: 'Error de ejemplo', requestId: 'qa' }, status),
        );
      await expect(
        createApiClient('/api/v1', send).request('/me', { decode: (data) => data }),
      ).rejects.toMatchObject({
        kind: 'http',
        status,
        detail: { code: 'API_ERROR', requestId: 'qa' },
        message: status < 500 ? 'Error de ejemplo' : 'El servidor no pudo completar la operación.',
      });
    },
  );

  it('emite 401 solo para solicitudes protegidas de la sesión vigente', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(json({}, 401));
    const client = createApiClient('/api/v1', send);
    const notify = vi.fn();
    const unsubscribe = client.onUnauthorized(notify);
    const outstanding = client.request('/me', { session: 'protected', decode: (data) => data });
    client.advanceSession();
    await expect(outstanding).rejects.toBeInstanceOf(ApiFailure);
    await expect(client.request('/auth/login', { decode: (data) => data })).rejects.toBeInstanceOf(
      ApiFailure,
    );
    expect(notify).not.toHaveBeenCalled();
    await expect(
      client.request('/me', { session: 'protected', decode: (data) => data }),
    ).rejects.toBeInstanceOf(ApiFailure);
    expect(notify).toHaveBeenCalledOnce();
    unsubscribe();
  });

  it('distingue abortos, fallos de red y respuestas inválidas', async () => {
    const send = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('network'))
      .mockResolvedValueOnce(new Response('<html>'))
      .mockResolvedValueOnce(json([]));
    const client = createApiClient('/api/v1', send);
    const decode = (data: unknown) => data;
    await expect(client.request('/me', { decode })).rejects.toMatchObject({ kind: 'network' });
    await expect(client.request('/me', { decode })).rejects.toMatchObject({
      kind: 'invalid-response',
    });
    const controller = new AbortController();
    controller.abort();
    await expect(
      client.request('/me', { signal: controller.signal, decode }),
    ).rejects.toMatchObject({ kind: 'aborted' });
  });

  it('descarta una respuesta privada emitida por una sesión anterior', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(json({ name: 'Cuenta anterior' }));
    const client = createApiClient('/api/v1', send);
    const decode = vi.fn((value: unknown) => value);
    const outstanding = client.request('/me', { session: 'protected', decode });
    client.advanceSession();
    await expect(outstanding).rejects.toMatchObject({ kind: 'aborted' });
    expect(decode).not.toHaveBeenCalled();
  });
});
