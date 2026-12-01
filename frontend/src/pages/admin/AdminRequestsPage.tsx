import { useState } from 'react';
import { ChevronDown, ChevronUp, ClipboardList, MapPin } from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { PaginationControls } from '@/components/domain/PaginationControls';
import { RequestStatusBadge } from '@/components/domain/RequestStatusBadge';
import { RequestStatusTimeline } from '@/components/domain/RequestStatusTimeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import type { AdminRequestsPageProps, AdminRequestStatusFilter } from '@/contracts/admin.contract';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';

export function AdminRequestsPage({
  requests = [],
  categories = [],
  services = [],
  isLoading = false,
  error = null,
  statusFilter,
  categoryFilter,
  onStatusFilterChange,
  onCategoryFilterChange,
  page = 1,
  hasNextPage = false,
  onPageChange,
  onRetry,
}: AdminRequestsPageProps) {
  const [localStatus, setLocalStatus] = useState<AdminRequestStatusFilter>('ALL');
  const [localCategory, setLocalCategory] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const currentStatus = statusFilter ?? localStatus;
  const currentCategory = categoryFilter ?? localCategory;

  const serviceMap = new Map(services.map((s) => [s.id, s]));

  const filteredRequests = requests.filter((req) => {
    if (currentStatus !== 'ALL' && req.status !== currentStatus) return false;
    if (currentCategory) {
      const svc = serviceMap.get(req.serviceId);
      if (!svc || svc.categoryId !== currentCategory) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Supervisión de solicitudes
        </h1>
        <p className="text-sm text-on-surface-variant">
          Consulta global de órdenes por estado y categoría con trazabilidad del historial de
          cambios.
        </p>
      </div>

      {/* Filters (Stitch 04) */}
      <Card>
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="admin-req-status">Estado de solicitud</Label>
            <Select
              id="admin-req-status"
              value={currentStatus}
              onChange={(e) => {
                const next = e.target.value as AdminRequestStatusFilter;
                if (statusFilter === undefined) setLocalStatus(next);
                onStatusFilterChange?.(next);
              }}
            >
              <option value="ALL">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="ACCEPTED">Aceptada</option>
              <option value="IN_PROGRESS">En progreso</option>
              <option value="COMPLETED">Finalizada</option>
              <option value="CANCELLED">Cancelada</option>
              <option value="REJECTED">Rechazada</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-req-category">Categoría</Label>
            <Select
              id="admin-req-category"
              value={currentCategory}
              onChange={(e) => {
                const next = e.target.value;
                if (categoryFilter === undefined) setLocalCategory(next);
                onCategoryFilterChange?.(next);
              }}
            >
              <option value="">Todas las categorías</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      <ErrorBanner error={error} onRetry={onRetry} />

      {isLoading ? (
        <LoadingState label="Cargando solicitudes registradas..." rows={3} />
      ) : filteredRequests.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No hay solicitudes para los filtros seleccionados"
          description="Cambia los filtros de estado o categoría para revisar otras órdenes."
        />
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const svc = serviceMap.get(req.serviceId);
            const deptName = getDepartmentName(req.location.departmentCode);
            const muniName = getMunicipalityName(req.location.municipalityCode);
            const isExpanded = expandedId === req.id;

            return (
              <Card key={req.id}>
                <CardHeader className="space-y-2 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <RequestStatusBadge status={req.status} />
                      <span className="font-mono text-xs text-on-surface-variant">{req.id}</span>
                    </div>
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      {req.createdAt
                        ? new Date(req.createdAt).toLocaleDateString('es-CO')
                        : 'Fecha sin informar'}
                    </span>
                  </div>
                  <CardTitle className="text-base">
                    {svc?.name ?? `Servicio ${req.serviceId}`}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-sm text-on-surface-variant">{req.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                      <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      <span>
                        {muniName}, {deptName}
                      </span>
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedId(isExpanded ? null : req.id)}
                    >
                      <span>{isExpanded ? 'Ocultar historial' : 'Ver historial de estados'}</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>

                  {isExpanded ? (
                    <div className="border-t border-outline-variant/60 pt-3">
                      <RequestStatusTimeline history={req.statusHistory} />
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}

          {onPageChange ? (
            <PaginationControls page={page} hasNextPage={hasNextPage} onPageChange={onPageChange} />
          ) : null}
        </div>
      )}
    </div>
  );
}
