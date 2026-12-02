import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock3,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { RatingStars } from '@/components/domain/RatingStars';
import { RequestSummaryCard } from '@/components/domain/RequestSummaryCard';
import { StatCard } from '@/components/domain/StatCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { TechnicianDashboardPageProps } from '@/contracts/technician.contract';

export function TechnicianDashboardPage({
  profile = null,
  requests,
  services = [],
  reviews = [],
  isLoading = false,
  isTogglingAvailability = false,
  error = null,
  onToggleAvailability,
  onRetry,
}: TechnicianDashboardPageProps) {
  const serviceMap = new Map(services.map((s) => [s.id, s.name]));
  const requestList = requests ?? [];
  const hasLoadedRequests = Array.isArray(requests) && !isLoading;

  const pendingRequests = requestList.filter((r) => r.status === 'PENDING');
  const pendingCount = hasLoadedRequests ? pendingRequests.length : null;
  const activeCount = hasLoadedRequests
    ? requestList.filter((r) => r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS').length
    : null;
  const completedCount = hasLoadedRequests
    ? requestList.filter((r) => r.status === 'COMPLETED').length
    : null;

  const isProfileIncomplete =
    !profile ||
    !profile.departmentCode ||
    !profile.municipalityCode ||
    !profile.specialtyIds ||
    profile.specialtyIds.length === 0;

  return (
    <div className="premium-page technician-overview space-y-8">
      <div className="premium-page-heading premium-heading-actions">
        <div className="space-y-1">
          <h1 className="premium-page-title">Panel operativo del técnico</h1>
          <p className="text-sm text-on-surface-variant">
            Administra tu disponibilidad operativa, atiende nuevas solicitudes y consulta tus
            reseñas visibles.
          </p>
        </div>

        <Button asChild variant="secondary">
          <Link to="/technician/profile">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
            <span>Editar perfil profesional</span>
          </Link>
        </Button>
      </div>

      <ErrorBanner error={error} onRetry={onRetry} />

      {isProfileIncomplete ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Completa tu perfil profesional</p>
              <p className="text-xs text-amber-900">
                Configura tus especialidades y municipio DIVIPOLA para aparecer en el catálogo de
                clientes.
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link to="/technician/profile">Configurar perfil</Link>
          </Button>
        </div>
      ) : null}

      {/* Availability Switch Card (Stitch 20/21) */}
      <Card className="premium-availability">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <Label
                id="tech-availability-label"
                htmlFor="tech-availability-switch"
                className="text-base font-semibold"
              >
                Disponibilidad para recibir solicitudes
              </Label>
              <Badge variant={profile?.available ? 'success' : 'outline'}>
                {profile?.available ? 'Disponible' : 'No disponible'}
              </Badge>
            </div>
            <p className="text-xs text-on-surface-variant">
              Activa o pausa tu visibilidad en el catálogo público según tu agenda actual.
            </p>
          </div>
          <Switch
            id="tech-availability-switch"
            aria-labelledby="tech-availability-label"
            checked={Boolean(profile?.available)}
            disabled={isTogglingAvailability || !onToggleAvailability}
            onCheckedChange={(checked) => {
              if (onToggleAvailability) {
                void onToggleAvailability(checked);
              }
            }}
          />
        </CardContent>
      </Card>

      {/* Operational KPIs */}
      <section
        aria-label="Indicadores operativos"
        className="premium-kpis grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Pendientes"
          value={pendingCount}
          hint="Esperando aceptación o rechazo"
          icon={<Clock3 className="h-5 w-5" />}
        />
        <StatCard
          label="En curso"
          value={activeCount}
          hint="Aceptadas y en progreso"
          icon={<Briefcase className="h-5 w-5" />}
        />
        <StatCard
          label="Finalizadas"
          value={completedCount}
          hint="Órdenes cerradas en vista actual"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
      </section>

      {/* Pending Queue */}
      <section aria-labelledby="tech-pending-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="tech-pending-heading" className="text-xl font-bold text-on-surface">
            Solicitudes pendientes
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/technician/requests">
              <span>Ver bandeja completa</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <LoadingState label="Cargando solicitudes asignadas..." rows={2} />
        ) : pendingRequests.length === 0 ? (
          <EmptyState
            title="Sin solicitudes pendientes por responder"
            description="Las nuevas órdenes de servicio que recibas aparecerán aquí para aceptarlas o rechazarlas."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {pendingRequests.slice(0, 4).map((req) => (
              <RequestSummaryCard
                key={req.id}
                request={req}
                serviceName={serviceMap.get(req.serviceId)}
                detailTo={`/technician/requests/${req.id}`}
                actionLabel="Revisar solicitud"
              />
            ))}
          </div>
        )}
      </section>

      {/* Visible Reviews */}
      <section aria-labelledby="tech-reviews-heading" className="space-y-4">
        <h2 id="tech-reviews-heading" className="text-xl font-bold text-on-surface">
          Reseñas visibles ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title="Aún no tienes reseñas cargadas"
            description="Cuando los clientes califiquen tus servicios completados se mostrarán aquí."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((review) => (
              <Card key={review.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <RatingStars rating={review.rating} />
                    {review.createdAt ? (
                      <span className="text-xs text-on-surface-variant">
                        {new Date(review.createdAt).toLocaleDateString('es-CO')}
                      </span>
                    ) : null}
                  </div>
                  <CardDescription>Calificación recibida</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-on-surface-variant">
                    {review.comment ?? 'Servicio calificado sin comentario adicional.'}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
