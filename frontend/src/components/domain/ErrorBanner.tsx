import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { ApiError } from '@/contracts/types';

export interface ErrorBannerProps {
  error: ApiError | string | null | undefined;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({
  error,
  title = 'No pudimos completar la operación',
  onRetry,
  className,
}: ErrorBannerProps) {
  if (!error) return null;

  const message = typeof error === 'string' ? error : error.message;
  const code = typeof error === 'string' ? undefined : error.code;

  return (
    <Alert variant="destructive" className={['premium-error', className].filter(Boolean).join(' ')}>
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="flex-1 space-y-1">
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>
          {message}
          {code ? <span className="ml-2 font-mono text-xs opacity-80">({code})</span> : null}
        </AlertDescription>
      </div>
      {onRetry ? (
        <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
          Reintentar
        </Button>
      ) : null}
    </Alert>
  );
}
