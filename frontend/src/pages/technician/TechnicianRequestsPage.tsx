import { useState } from 'react';
import { Briefcase } from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { PaginationControls } from '@/components/domain/PaginationControls';
import { RequestSummaryCard } from '@/components/domain/RequestSummaryCard';
import { Button } from '@/components/ui/button';
import type {
  TechnicianRequestFilter,
  TechnicianRequestsPageProps,
} from '@/contracts/technician.contract';
import { cn } from '@/lib/utils';

const FILTER_OPTIONS: { value: TechnicianRequestFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'ACCEPTED', label: 'Aceptadas' },
  { value: 'IN_PROGRESS', label: 'En progreso' },
  { value: 'HISTORY', label: 'Historial' },
];

export function TechnicianRequestsPage({
  requests = [],
  services = [],
  isLoading = false,
  error = null,
  statusFilter,
  onStatusFilterChange,
  page = 1,
  hasNextPage = false,
  onPageChange,
  onRetry,
}: TechnicianRequestsPageProps) {
  const [localFilter, setLocalFilter] = useState<TechnicianRequestFilter>('ALL');
  const activeFilter = statusFilter ?? localFilter;

  const handleSelectFilter = (next: TechnicianRequestFilter) => {
    if (statusFilter === undefined) {
      setLocalFilter(next);
    }
    onStatusFilterChange?.(next);
  };

  const serviceMap = new Map(services.map((s) => [s.id, s.name]));

  const visibleRequests =
    activeFilter === 'ALL'
      ? requests
      : activeFilter === 'HISTORY'
        ? requests.filter(
            (r) => r.status === 'COMPLETED' || r.status === 'REJECTED' || r.status === 'CANCELLED',
          )
        : requests.filter((r) => r.status === activeFilter);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Solicitudes recibidas
        </h1>
        <p className="text-sm text-on-surface-variant">
          Acepta o rechaza órdenes pendientes y gestiona el avance hasta su finalización.
        </p>
      </div>

      <nav aria-label="Filtrar solicitudes de técnico" className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((opt) => {
          const selected = activeFilter === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={selected}
              onClick={() => handleSelectFilter(opt.value)}
              className={cn(
                'min-h-10 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                selected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </nav>

      <ErrorBanner error={error} onRetry={onRetry} />

      {isLoading ? (
        <LoadingState label="Cargando solicitudes asignadas..." rows={3} />
      ) : visibleRequests.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6" />}
          title="No hay solicitudes en esta bandeja"
          description="Cuando un cliente seleccione tus servicios o cambies el filtro verás las órdenes aquí."
          action={
            activeFilter !== 'ALL' ? (
              <Button type="button" variant="secondary" onClick={() => handleSelectFilter('ALL')}>
                Ver todas
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRequests.map((req) => (
              <RequestSummaryCard
                key={req.id}
                request={req}
                serviceName={serviceMap.get(req.serviceId)}
                detailTo={`/technician/requests/${req.id}`}
                actionLabel="Gestionar servicio"
              />
            ))}
          </div>

          {onPageChange ? (
            <PaginationControls
              page={page}
              hasNextPage={hasNextPage}
              onPageChange={onPageChange}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
