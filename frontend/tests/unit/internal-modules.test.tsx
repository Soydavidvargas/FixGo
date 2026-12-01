import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, DEFAULT_AUTH_VALUE } from '@/contracts/auth.contract';
import { metricsSchema } from '@/contracts/admin.api.contract';
import { canCancel, newRequestSchema, newReviewSchema } from '@/contracts/requests.contract';
import { technicianActions, technicianUpdateSchema } from '@/contracts/technician.api.contract';
import { useClientRequest, useManualRequestOptions } from '@/hooks/useClientModule';
import { useTechnicianRequest } from '@/hooks/useTechnicianModule';

const id = '1234567890abcdef01234567';
const techId = '2234567890abcdef01234567';
const clientId = '3234567890abcdef01234567';

const draft = {
  serviceId: id,
  technicianId: techId,
  description: 'Revisar la instalación de prueba',
  location: { departmentCode: '05', municipalityCode: '05001', address: 'Dirección ficticia' },
};
const request = {
  id,
  clientId,
  technicianId: techId,
  serviceId: id,
  status: 'PENDING',
  location: { departmentCode: '05', municipalityCode: '05001' },
  statusHistory: [],
};

afterEach(() => vi.unstubAllGlobals());

describe('reglas de los formularios y permisos de presentación internos', () => {
  it('valida localidad, descripción y calificación antes de enviar', () => {
    expect(newRequestSchema.safeParse(draft).success).toBe(true);
    expect(
      newRequestSchema.safeParse({
        ...draft,
        location: { ...draft.location, municipalityCode: '11001' },
      }).success,
    ).toBe(false);
    expect(newRequestSchema.safeParse({ ...draft, description: 'Corta' }).success).toBe(false);
    expect(newReviewSchema.safeParse({ rating: 4.5 }).success).toBe(false);
    expect(newReviewSchema.safeParse({ rating: 1 }).success).toBe(true);
  });

  it('aplica las transiciones al rol y mantiene la ejecución tras marcar no disponible', () => {
    expect(canCancel('ACCEPTED', 'CLIENT')).toBe(true);
    expect(canCancel('IN_PROGRESS', 'CLIENT')).toBe(false);
    expect(canCancel('PENDING', 'TECHNICIAN')).toBe(false);
    expect(technicianActions('PENDING', true)).toEqual(['ACCEPTED', 'REJECTED']);
    expect(technicianActions('PENDING', false)).toEqual(['REJECTED']);
    expect(technicianActions('ACCEPTED', false)).toEqual(['IN_PROGRESS']);
    expect(technicianActions('IN_PROGRESS', false)).toEqual(['COMPLETED']);
    expect(technicianActions('COMPLETED', true)).toEqual([]);
  });

  it('rechaza especialidades duplicadas y conserva métricas ausentes', () => {
    const profile = { ...draft.location, available: true, bio: '', experienceYears: 0 };
    const { address, ...locationAndProfile } = profile;
    expect(address).toBe(draft.location.address);
    expect(
      technicianUpdateSchema.safeParse({ ...locationAndProfile, specialtyIds: [id, id] }).success,
    ).toBe(false);
    expect(metricsSchema.parse({ activeUsers: 2 })).toEqual({ activeUsers: 2 });
  });

  it('bloquea un doble envío en curso y no envía el formulario inválido', async () => {
    const key = '9185953f-bc99-4c85-8952-36020028462e';
    let finish: ((value: Response) => void) | undefined;
    const send = vi.fn<typeof fetch>(async (input) => {
      if (input === '/api/v1/requests')
        return new Promise((resolve) => {
          finish = resolve;
        });
      return Response.json([]);
    });
    vi.stubGlobal('fetch', send);
    const { result } = renderHook(() => useManualRequestOptions('', '', ''));
    await waitFor(() => expect(result.current.options.status).toBe('ready'));

    await act(async () => {
      const invalid = await result.current.submit.run({ ...draft, description: '' }, key);
      expect(invalid).toMatchObject({ ok: false, fields: { description: expect.any(String) } });
    });
    expect(send.mock.calls.filter(([path]) => path === '/api/v1/requests')).toHaveLength(0);

    await act(async () => {
      const first = result.current.submit.run(draft, key);
      const second = await result.current.submit.run(draft, key);
      expect(second).toMatchObject({ ok: false, message: 'Ya hay un envío en curso.' });
      finish?.(Response.json(request, { status: 201 }));
      expect(await first).toMatchObject({ ok: true, data: { status: 'PENDING' } });
    });
    expect(send.mock.calls.filter(([path]) => path === '/api/v1/requests')).toHaveLength(1);
    const outgoing = send.mock.calls.find(([path]) => path === '/api/v1/requests');
    expect(new Headers(outgoing?.[1]?.headers).get('Idempotency-Key')).toBe(key);
    expect(result.current.submit.busy).toBe(false);
  });

  it('oculta la calificación tras el conflicto de reseña ya registrada', async () => {
    const send = vi.fn<typeof fetch>(async (input) =>
      input === `/api/v1/requests/${id}/review`
        ? Response.json(
            { code: 'REVIEW_ALREADY_EXISTS', message: 'Ya fue calificada.' },
            { status: 409 },
          )
        : Response.json({ ...request, status: 'COMPLETED' }),
    );
    vi.stubGlobal('fetch', send);
    function wrapper({ children }: { children: ReactNode }) {
      return (
        <AuthContext.Provider
          value={{
            ...DEFAULT_AUTH_VALUE,
            status: 'authenticated',
            user: { id: clientId, name: 'Cuenta ficticia', active: true, role: 'CLIENT' },
          }}
        >
          {children}
        </AuthContext.Provider>
      );
    }
    const { result } = renderHook(() => useClientRequest(id), { wrapper });
    await waitFor(() => expect(result.current.allowReview).toBe(true));
    expect(result.current.allowCancel).toBe(false);
    await act(async () => {
      expect(await result.current.review.run({ rating: 4 })).toMatchObject({
        ok: false,
        code: 'REVIEW_ALREADY_EXISTS',
      });
    });
    expect(result.current.allowReview).toBe(false);
  });

  it('presenta al técnico asignado solo las acciones permitidas y actualiza el detalle', async () => {
    let status: 'PENDING' | 'ACCEPTED' = 'PENDING';
    const send = vi.fn<typeof fetch>(async (input, options) => {
      if (input === '/api/v1/technicians/me')
        return Response.json({ id: techId, name: 'Técnico', available: true });
      if (options?.method === 'PATCH') status = 'ACCEPTED';
      return Response.json({ ...request, status });
    });
    vi.stubGlobal('fetch', send);
    function wrapper({ children }: { children: ReactNode }) {
      return (
        <AuthContext.Provider
          value={{
            ...DEFAULT_AUTH_VALUE,
            status: 'authenticated',
            user: { id: techId, name: 'Cuenta ficticia', active: true, role: 'TECHNICIAN' },
          }}
        >
          {children}
        </AuthContext.Provider>
      );
    }
    const { result } = renderHook(() => useTechnicianRequest(id), { wrapper });
    await waitFor(() => expect(result.current.actions).toEqual(['ACCEPTED', 'REJECTED']));
    await act(async () => {
      expect(await result.current.transition.run('COMPLETED')).toMatchObject({
        ok: false,
        status: 409,
      });
      expect(await result.current.transition.run('ACCEPTED')).toMatchObject({ ok: true });
    });
    await waitFor(() => expect(result.current.actions).toEqual(['IN_PROGRESS']));
    expect(send.mock.calls.filter(([, options]) => options?.method === 'PATCH')).toHaveLength(1);
  });
});
