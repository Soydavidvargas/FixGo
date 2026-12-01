import { useEffect, useState } from 'react';
import { errorMessage } from '@/lib/apiClient';

type QueryState<T> =
  | { status: 'loading'; data: null; error: null }
  | { status: 'ready'; data: T; error: null }
  | { status: 'error'; data: null; error: string };

export function useApiQuery<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    revision: number;
    state: QueryState<T>;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setResult({ load, revision, state: { status: 'ready', data, error: null } });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            load,
            revision,
            state: { status: 'error', data: null, error: errorMessage(error) },
          });
        }
      },
    );
    return () => controller.abort();
  }, [load, revision]);

  const state: QueryState<T> =
    result?.load === load && result.revision === revision
      ? result.state
      : { status: 'loading', data: null, error: null };
  return { ...state, retry: () => setRevision((value) => value + 1) };
}
