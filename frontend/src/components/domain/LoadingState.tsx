import { Skeleton } from '@/components/ui/skeleton';

export interface LoadingStateProps {
  label?: string;
  rows?: number;
}

export function LoadingState({ label = 'Cargando información...', rows = 3 }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="text-sm font-medium text-on-surface-variant">{label}</p>
      <div aria-hidden="true" className="premium-loading grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="space-y-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
