import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, MapPin, PlayCircle, XCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/domain/ConfirmDialog';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { RatingStars } from '@/components/domain/RatingStars';
import { RequestStatusBadge } from '@/components/domain/RequestStatusBadge';
import { RequestStatusTimeline } from '@/components/domain/RequestStatusTimeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type {
  TechnicianRequestDetailPageProps,
  TechnicianTransitionStatus,
} from '@/contracts/technician.contract';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';

export function TechnicianRequestDetailPage({
  request = null,
  service = null,
  review = null,
  allowedActions,
  isLoading = false,
  isUpdatingStatus = false,
  error = null,
  actionError = null,
  onTransitionStatus,
  onRetry,
}: TechnicianRequestDetailPageProps) {
  const [confirmAction, setConfirmAction] = useState<'REJECTED' | 'COMPLETED' | null>(null);

  if (isLoading) {
    return <LoadingState label="Cargando detalle de la solicitud..." rows={3} />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <Button asChild variant="secondary">
          <Link to="/technician/requests">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a solicitudes</span>
          </Link>
        </Button>
      </div>
    );
  }

  if (!request) {
    return (
      <EmptyState
        title="Solicitud no encontrada"
        description="Esta orden no existe o no está asignada a tu cuenta técnica."
        action={
          <Button asChild>
            <Link to="/technician/requests">Volver a solicitudes</Link>
          </Button>
        }
      />
    );
  }

  const deptName = getDepartmentName(request.location.departmentCode);
  const muniName = getMunicipalityName(request.location.municipalityCode);

  const canRevealExactAddress =
    Boolean(request.location.address) &&
    (request.status === 'ACCEPTED' ||
      request.status === 'IN_PROGRESS' ||
      request.status === 'COMPLETED' ||
      (request.status === 'CANCELLED' &&
        request.statusHistory.some(({ status }) => status === 'ACCEPTED')));
  const canTransition = (action: TechnicianTransitionStatus) =>
    allowedActions?.includes(action) ?? true;

  const handleTransition = async (nextStatus: TechnicianTransitionStatus) => {
    if (onTransitionStatus) {
      await onTransitionStatus(request.id, nextStatus);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/technician/requests">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a solicitudes recibidas</span>
          </Link>
        </Button>
      </div>

      <ErrorBanner error={actionError} />

      {/* Main Work Order Card (Stitch 22) */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <RequestStatusBadge status={request.status} />
            <span className="text-xs text-on-surface-variant tabular-nums">
              {request.createdAt
                ? `Creada el ${new Date(request.createdAt).toLocaleDateString('es-CO')}`
                : 'Fecha de creación sin informar'}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface leading-snug">
            {service?.name ?? `Servicio ${request.serviceId}`}
          </h1>
          <CardDescription>Detalle y ejecución de trabajo</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-on-surface">Necesidad reportada</h2>
            <p className="text-sm leading-relaxed text-on-surface-variant">{request.description}</p>
          </div>

          <div className="rounded-xl bg-surface-container-low p-4 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-on-surface">
              <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                {muniName}, {deptName}
              </span>
            </p>
            {canRevealExactAddress ? (
              <p className="mt-1.5 text-sm font-medium text-on-surface">
                Dirección del servicio: {request.location.address}
              </p>
            ) : (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-on-surface-variant">
                <Lock className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  La dirección exacta del cliente permanece protegida hasta que aceptes la
                  solicitud.
                </span>
              </p>
            )}
          </div>

          {/* State Machine Actions */}
          <div className="flex flex-wrap items-center gap-3 border-t border-outline-variant/60 pt-4">
            {request.status === 'PENDING' ? (
              <>
                <Button
                  type="button"
                  disabled={isUpdatingStatus || !canTransition('ACCEPTED')}
                  onClick={() => void handleTransition('ACCEPTED')}
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Aceptar solicitud</span>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isUpdatingStatus || !canTransition('REJECTED')}
                  onClick={() => setConfirmAction('REJECTED')}
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Rechazar solicitud</span>
                </Button>
              </>
            ) : null}

            {request.status === 'ACCEPTED' ? (
              <Button
                type="button"
                disabled={isUpdatingStatus || !canTransition('IN_PROGRESS')}
                onClick={() => void handleTransition('IN_PROGRESS')}
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                <span>Iniciar trabajo</span>
              </Button>
            ) : null}

            {request.status === 'IN_PROGRESS' ? (
              <Button
                type="button"
                disabled={isUpdatingStatus || !canTransition('COMPLETED')}
                onClick={() => setConfirmAction('COMPLETED')}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Finalizar trabajo</span>
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Historial de estados</CardTitle>
        </CardHeader>
        <CardContent>
          <RequestStatusTimeline history={request.statusHistory} />
        </CardContent>
      </Card>

      {/* Read-only Review if present */}
      {review ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Calificación del cliente</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <RatingStars rating={review.rating} size="md" />
              {review.createdAt ? (
                <span className="text-xs text-on-surface-variant">
                  {new Date(review.createdAt).toLocaleDateString('es-CO')}
                </span>
              ) : null}
            </div>
            <p className="text-sm text-on-surface-variant">
              {review.comment ?? 'Servicio calificado sin comentario adicional.'}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={
          confirmAction === 'REJECTED'
            ? '¿Rechazar esta solicitud?'
            : '¿Marcar trabajo como finalizado?'
        }
        description={
          confirmAction === 'REJECTED'
            ? 'La solicitud pasará a estado Rechazada y no podrás aceptarla después.'
            : 'Confirma que el servicio domiciliario fue completado. El cliente podrá dejar una reseña.'
        }
        confirmLabel={confirmAction === 'REJECTED' ? 'Sí, rechazar' : 'Sí, finalizar trabajo'}
        cancelLabel="Volver"
        destructive={confirmAction === 'REJECTED'}
        isLoading={isUpdatingStatus}
        onConfirm={async () => {
          if (!confirmAction) return;
          const target = confirmAction;
          setConfirmAction(null);
          await handleTransition(target);
        }}
      />
    </div>
  );
}
