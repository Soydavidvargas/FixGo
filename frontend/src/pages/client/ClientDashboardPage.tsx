import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  PlusCircle,
  UserCircle,
  Wrench,
} from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { RequestSummaryCard } from '@/components/domain/RequestSummaryCard';
import { StatCard } from '@/components/domain/StatCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contracts/auth.contract';
import type { ClientDashboardPageProps } from '@/contracts/client.contract';

export function ClientDashboardPage({
  user: userProp,
  categories = [],
  services = [],
  requests,
  isLoading = false,
  error = null,
  onRetry,
}: ClientDashboardPageProps) {
  const { user: authUser } = useAuth();
  const activeUser = userProp ?? authUser;

  const activeCategories = categories.filter((c) => c.active);
  const serviceMap = new Map(services.map((svc) => [svc.id, svc.name]));
  const requestList = requests ?? [];

  const hasLoadedRequests = Array.isArray(requests) && !isLoading;
  const openCount = hasLoadedRequests
    ? requestList.filter((r) => r.status === 'PENDING' || r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS').length
    : null;
  const completedCount = hasLoadedRequests
    ? requestList.filter((r) => r.status === 'COMPLETED').length
    : null;
  const totalVisibleCount = hasLoadedRequests ? requestList.length : null;

  const recentRequests = requestList.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Header Banner (Stitch 07) */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/20 bg-gradient-to-br from-surface-container-lowest to-surface-container-low p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Bienvenido{activeUser?.name ? `, ${activeUser.name}` : ''}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
            Panel del cliente
          </h1>
          <p className="max-w-xl text-sm text-on-surface-variant">
            Crea nuevas solicitudes seleccionando manualmente tu especialidad y haz seguimiento en
            tiempo real a cada visita.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild size="lg">
            <Link to="/client/requests/new">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Solicitar servicio</span>
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/client/profile">
              <UserCircle className="h-4 w-4" aria-hidden="true" />
              <span>Mi perfil</span>
            </Link>
          </Button>
        </div>
      </section>

      <ErrorBanner error={error} onRetry={onRetry} />

      {/* Real derived KPI cards */}
      <section aria-label="Resumen de actividad" className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Solicitudes activas"
          value={openCount}
          hint="Pendientes, aceptadas o en progreso"
          icon={<Clock3 className="h-5 w-5" />}
        />
        <StatCard
          label="Servicios finalizados"
          value={completedCount}
          hint="Listos o disponibles para reseña"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="Total en vista actual"
          value={totalVisibleCount}
          hint="Según registros cargados"
          icon={<ClipboardList className="h-5 w-5" />}
        />
      </section>

      {/* Manual Category Selection Shortcuts */}
      <section aria-labelledby="client-categories-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="client-categories-heading" className="text-xl font-bold text-on-surface">
              Categorías disponibles
            </h2>
            <p className="text-sm text-on-surface-variant">
              Elige directamente una especialidad para iniciar tu solicitud paso a paso.
            </p>
          </div>
          <Button asChild variant="link" className="px-0">
            <Link to="/services">
              Explorar catálogo y técnicos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {activeCategories.length === 0 ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-on-surface">
                  Selección manual de categoría y servicio
                </p>
                <p className="text-xs text-on-surface-variant">
                  Accede al formulario guiado para explorar categorías activas y técnicos en tu
                  municipio.
                </p>
              </div>
              <Button asChild variant="secondary">
                <Link to="/client/requests/new">Ir al formulario de solicitud</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeCategories.map((category) => (
              <Card key={category.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Wrench className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-base">{category.name}</CardTitle>
                  <CardDescription>
                    {category.description ?? 'Especialidad disponible para solicitud directa.'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="secondary" size="sm" className="w-full justify-between">
                    <Link
                      to={`/client/requests/new?categoryId=${encodeURIComponent(category.id)}`}
                    >
                      <span>Solicitar {category.name}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Recent Requests */}
      <section aria-labelledby="client-recent-requests-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="client-recent-requests-heading" className="text-xl font-bold text-on-surface">
            Solicitudes recientes
          </h2>
          <Button asChild variant="ghost" size="sm">
            <Link to="/client/requests">
              <span>Ver todas</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <LoadingState label="Cargando tus solicitudes..." rows={2} />
        ) : recentRequests.length === 0 ? (
          <EmptyState
            title="Aún no tienes solicitudes registradas"
            description="Cuando solicites un servicio domiciliario podrás consultar su estado y calificar al técnico desde aquí."
            action={
              <Button asChild>
                <Link to="/client/requests/new">Crear primera solicitud</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {recentRequests.map((req) => (
              <RequestSummaryCard
                key={req.id}
                request={req}
                serviceName={serviceMap.get(req.serviceId)}
                detailTo={`/client/requests/${req.id}`}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
