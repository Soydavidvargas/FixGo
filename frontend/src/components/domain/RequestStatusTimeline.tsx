import { Clock3 } from 'lucide-react';
import { RequestStatusBadge } from '@/components/domain/RequestStatusBadge';
import type { RequestStatusHistoryItem } from '@/contracts/types';
import { cn } from '@/lib/utils';

export interface RequestStatusTimelineProps {
  history: RequestStatusHistoryItem[];
  actorLabels?: Record<string, string>;
  className?: string;
}

export function RequestStatusTimeline({
  history,
  actorLabels,
  className,
}: RequestStatusTimelineProps) {
  if (history.length === 0) {
    return (
      <p className="text-sm text-on-surface-variant">
        Aún no hay movimientos registrados en el historial.
      </p>
    );
  }

  return (
    <ol aria-label="Historial de estados" className={cn('space-y-4', className)}>
      {history.map((item, idx) => {
        const actor = actorLabels?.[item.changedBy] ?? item.changedBy;
        const formattedDate = new Date(item.changedAt).toLocaleString('es-CO', {
          dateStyle: 'medium',
          timeStyle: 'short',
        });

        return (
          <li
            key={`${item.status}-${item.changedAt}-${idx}`}
            className="relative flex flex-col gap-1.5 rounded-xl border border-outline-variant/60 bg-surface-container-low/60 p-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <RequestStatusBadge status={item.status} />
              <span className="text-xs text-on-surface-variant">
                Actualizado por <span className="font-medium text-on-surface">{actor}</span>
              </span>
            </div>
            <time
              dateTime={item.changedAt}
              className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant tabular-nums"
            >
              <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{formattedDate}</span>
            </time>
          </li>
        );
      })}
    </ol>
  );
}
