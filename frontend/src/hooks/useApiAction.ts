import { useRef, useState } from 'react';
import { ZodError } from 'zod';
import { ApiFailure, errorMessage } from '@/lib/apiClient';

export type ActionFailure = {
  ok: false;
  message: string;
  fields: Record<string, string>;
  status?: number;
  code?: string;
  kind?: ApiFailure['kind'];
};

type ActionResult<T> = { ok: true; data: T } | ActionFailure;

function describeFailure(error: unknown): ActionFailure {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      const path = issue.path.map(String).join('.');
      if (!(path in fields)) fields[path] = issue.message;
    }
    return { ok: false, message: 'Revisa los datos del formulario.', fields };
  }
  return {
    ok: false,
    message: errorMessage(error),
    fields: {},
    ...(error instanceof ApiFailure
      ? { kind: error.kind, status: error.status ?? undefined, code: error.detail?.code }
      : {}),
  };
}

export function useApiAction<Args extends unknown[], T>(perform: (...args: Args) => Promise<T>) {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ActionFailure | null>(null);

  async function run(...args: Args): Promise<ActionResult<T>> {
    if (inFlight.current) return { ok: false, message: 'Ya hay un envío en curso.', fields: {} };
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      return { ok: true, data: await perform(...args) };
    } catch (failure) {
      const result = describeFailure(failure);
      setError(result);
      return result;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return { busy, error, run };
}
