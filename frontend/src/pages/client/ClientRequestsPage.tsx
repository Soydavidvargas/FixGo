import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, PlusCircle } from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { PaginationControls } from '@/components/domain/PaginationControls';
import { RequestSummaryCard } from '@/components/domain/RequestSummaryCard';
import { Button } from '@/components/ui/button';
import type { ClientRequestFilter, ClientRequestsPageProps } from '@/contracts/client.contract';
import { cn } from '@/lib/utils';

const FILTER_OPTIONS: { value: ClientRequestFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'ACCEPTED', label: 'Aceptadas' },
  { value: 'IN_PROGRESS', label: 'En progreso' },
  { value: 'COMPLETED', label: 'Finalizadas' },
  { value: 'CANCELLED', label: 'Canceladas' },
  { value: 'REJECTED', label: 'Rechazadas' },
];

export function ClientRequestsPage({
  requests = [],
  services = [],
  technicians = [],
  isLoading = false,
  error = null,
  statusFilter,
  onStatusFilterChange,
  page = 1,
  hasNextPage = false,
  onPageChange,
  onRetry,
}: ClientRequestsPageProps) {
  const [localFilter, setLocalFilter] = useState<ClientRequestFilter>('ALL');
  const activeFilter = statusFilter ?? localFilter;

  const handleSelectFilter = (next: ClientRequestFilter) => {
    if (statusFilter === undefined) {
      setLocalFilter(next);
    }
    onStatusFilterChange?.(next);
  };

  const serviceMap = new Map(services.map((s) => [s.id, s.name]));
  const techMap = new Map(technicians.map((t) => [t.id, t.name]));

  const visibleRequests =
    activeFilter === 'ALL'
      ? requests
      : activeFilter === 'OPEN'
        ? requests.filter(
            (r) => r.status === 'PENDING' || r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS',
          )
        : requests.filter((r) => r.status === activeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
            Mis solicitudes
          </h1>
          <p className="text-sm text-on-surface-variant">
            Consulta tu historial completo, filtra por estado y accede al detalle de cada servicio.
          </p>
        </div>

        <Button asChild>
          <Link to="/client/requests/new">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Nueva solicitud</span>
          </Link>
        </Button>
      </div>

      {/* Status Filter Chips */}
      <nav aria-label="Filtrar solicitudes por estado" className="flex flex-wrap gap-2">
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
        <LoadingState label="Cargando historial de solicitudes..." rows={3} />
      ) : visibleRequests.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No hay solicitudes para mostrar"
          description={
            activeFilter === 'ALL'
              ? 'Todavía no has creado solicitudes en FixGo.'
              : 'No se encontraron solicitudes con el estado seleccionado.'
          }
          action={
            activeFilter === 'ALL' ? (
              <Button asChild>
                <Link to="/client/requests/new">Solicitar mi primer servicio</Link>
              </Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => handleSelectFilter('ALL')}>
                Ver todas las solicitudes
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRequests.map((req) => {
              const techName = techMap.get(req.technicianId);
              return (
                <RequestSummaryCard
                  key={req.id}
                  request={req}
                  serviceName={serviceMap.get(req.serviceId)}
                  counterpartLabel={techName ? `Técnico: ${techName}` : undefined}
                  detailTo={`/client/requests/${req.id}`}
                />
              );
            })}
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
