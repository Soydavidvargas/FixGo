import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useAuthSession } from '@/hooks/useAuthSession';

const user = { id: 'qa', name: 'Cliente QA', active: true, role: 'CLIENT' };

afterEach(() => vi.unstubAllGlobals());

it('recupera la cookie con /me, entra con el usuario real y detecta la sesión revocada al enfocar', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json(user))
    .mockResolvedValueOnce(Response.json({}, { status: 401 }));
  vi.stubGlobal('fetch', send);
  const { result } = renderHook(() => useAuthSession());
  await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
  await act(async () => {
    await result.current.login?.({ email: 'client@example.com', password: 'synthetic-password' });
  });
  expect(result.current.user).toEqual(user);
  act(() => window.dispatchEvent(new Event('focus')));
  await waitFor(() => expect(result.current.status).toBe('unauthenticated'));
  expect(result.current.user).toBeNull();
  expect(send.mock.calls.map(([url]) => url)).toEqual([
    '/api/v1/me',
    '/api/v1/auth/login',
    '/api/v1/me',
  ]);
});

it('mantiene la sesión si no pudo cerrar y la limpia tras el 204', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(user))
    .mockRejectedValueOnce(new TypeError('network'))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', send);
  const { result } = renderHook(() => useAuthSession());
  await waitFor(() => expect(result.current.status).toBe('authenticated'));
  await act(async () => {
    await expect(result.current.logout()).rejects.toMatchObject({ kind: 'network' });
  });
  expect(result.current.user).toEqual(user);
  await act(async () => {
    await result.current.logout();
  });
  expect(result.current.status).toBe('unauthenticated');
});

it('distingue un fallo de verificación de una sesión anónima y permite reintentar', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({}, { status: 500 }))
    .mockResolvedValueOnce(Response.json(user));
  vi.stubGlobal('fetch', send);
  const { result } = renderHook(() => useAuthSession());
  await waitFor(() => expect(result.current.status).toBe('error'));
  expect(result.current.error).toBeTruthy();
  await act(async () => {
    await result.current.refreshSession();
  });
  expect(result.current.status).toBe('authenticated');
});
