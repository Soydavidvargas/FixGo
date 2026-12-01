import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  label: string;
  value: number | null | undefined;
  hint?: string;
  icon?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, hint, icon, className }: StatCardProps) {
  const displayValue = typeof value === 'number' && Number.isFinite(value) ? value : '—';

  return (
    <Card className={cn('bg-surface-container-lowest', className)}>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant">
            {label}
          </p>
          <p className="text-2xl font-bold tracking-tight text-on-surface tabular-nums">
            {displayValue}
          </p>
          {hint ? <p className="text-xs text-on-surface-variant">{hint}</p> : null}
        </div>
        {icon ? (
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
          >
            {icon}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
