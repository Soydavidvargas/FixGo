import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FolderKanban,
  Users,
  Wrench,
} from 'lucide-react';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { StatCard } from '@/components/domain/StatCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AdminDashboardPageProps } from '@/contracts/admin.contract';

export function AdminDashboardPage({
  metrics = null,
  isLoading = false,
  error = null,
  onRetry,
}: AdminDashboardPageProps) {
  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Panel administrativo
        </h1>
        <p className="text-sm text-on-surface-variant">
          Supervisa métricas reales de operación, administra cuentas de usuario y mantén actualizado
          el catálogo de servicios.
        </p>
      </div>

      <ErrorBanner error={error} onRetry={onRetry} />

      {isLoading ? (
        <LoadingState label="Cargando métricas operativas..." rows={4} />
      ) : (
        <section aria-label="Indicadores operativos reales" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Usuarios activos"
            value={metrics ? metrics.activeUsers : null}
            hint="Cuentas habilitadas en plataforma"
            icon={<Users className="h-5 w-5" />}
          />
          <StatCard
            label="Técnicos"
            value={metrics ? metrics.technicians : null}
            hint="Especialistas registrados"
            icon={<Wrench className="h-5 w-5" />}
          />
          <StatCard
            label="Solicitudes pendientes"
            value={metrics ? metrics.pendingRequests : null}
            hint="En espera de respuesta técnica"
            icon={<Clock3 className="h-5 w-5" />}
          />
          <StatCard
            label="Solicitudes completadas"
            value={metrics ? metrics.completedRequests : null}
            hint="Servicios finalizados"
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
        </section>
      )}

      <p className="text-xs text-on-surface-variant">
        Los indicadores mostrados corresponden exclusivamente a métricas reales registradas por el
        servidor (`GET /admin/metrics`).
      </p>

      {/* Quick Admin Modules (Stitch 02) */}
      <section aria-label="Accesos administrativos" className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-lg">Gestión de usuarios</CardTitle>
            <CardDescription>
              Activa o desactiva cuentas preservando la protección del último administrador activo.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full justify-between">
              <Link to="/admin/users">
                <span>Administrar usuarios</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderKanban className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-lg">Catálogo de servicios</CardTitle>
            <CardDescription>
              Crea, edita y activa/desactiva categorías y servicios sin eliminación física.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full justify-between">
              <Link to="/admin/catalog">
                <span>Gestionar catálogo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between">
          <CardHeader>
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ClipboardList className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-lg">Supervisión de solicitudes</CardTitle>
            <CardDescription>
              Consulta el estado global de solicitudes por categoría e historial de cambios.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary" className="w-full justify-between">
              <Link to="/admin/requests">
                <span>Supervisar órdenes</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
