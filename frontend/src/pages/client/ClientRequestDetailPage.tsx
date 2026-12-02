import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin, Star, XCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/domain/ConfirmDialog';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { RatingStars } from '@/components/domain/RatingStars';
import { RequestStatusBadge } from '@/components/domain/RequestStatusBadge';
import { RequestStatusTimeline } from '@/components/domain/RequestStatusTimeline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { reviewFormSchema, type ClientRequestDetailPageProps } from '@/contracts/client.contract';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';
import { cn } from '@/lib/utils';

export function ClientRequestDetailPage({
  request = null,
  service = null,
  technician = null,
  review = null,
  canCancel: allowCancel,
  canReview: allowReview,
  isLoading = false,
  isCancelling = false,
  isSubmittingReview = false,
  error = null,
  actionError = null,
  onCancel,
  onSubmitReview,
  onRetry,
}: ClientRequestDetailPageProps) {
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSaved, setReviewSaved] = useState(false);

  if (isLoading) {
    return <LoadingState label="Cargando detalle de la solicitud..." rows={3} />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <Button asChild variant="secondary">
          <Link to="/client/requests">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a mis solicitudes</span>
          </Link>
        </Button>
      </div>
    );
  }

  if (!request) {
    return (
      <EmptyState
        title="Solicitud no encontrada"
        description="No pudimos localizar esta solicitud o no pertenece a tu cuenta."
        action={
          <Button asChild>
            <Link to="/client/requests">Volver a mis solicitudes</Link>
          </Button>
        }
      />
    );
  }

  const canCancel = allowCancel ?? (request.status === 'PENDING' || request.status === 'ACCEPTED');
  const canReview = (allowReview ?? request.status === 'COMPLETED') && !review && !reviewSaved;
  const deptName = getDepartmentName(request.location.departmentCode);
  const muniName = getMunicipalityName(request.location.municipalityCode);

  const handleConfirmCancel = async () => {
    if (onCancel) {
      await onCancel(request.id);
    }
    setConfirmCancelOpen(false);
  };

  const handleReviewSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = reviewFormSchema.safeParse({
      rating,
      comment: comment.trim().length > 0 ? comment.trim() : undefined,
    });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message ?? 'Revisa tu calificación');
      return;
    }

    setReviewError(null);
    if (onSubmitReview) {
      if ((await onSubmitReview(request.id, parsed.data)) === false) return;
      setReviewSaved(true);
    }
  };

  return (
    <div className="premium-page client-detail space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/client/requests">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a mis solicitudes</span>
          </Link>
        </Button>
      </div>

      <ErrorBanner error={actionError} />

      {/* Main Request Card (Stitch 08) */}
      <Card>
        <CardHeader className="premium-detail-heading space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <RequestStatusBadge status={request.status} />
            <span className="text-xs text-on-surface-variant tabular-nums">
              {request.createdAt
                ? `Creada el ${new Date(request.createdAt).toLocaleDateString('es-CO')}`
                : 'Fecha de creación sin informar'}
            </span>
          </div>
          <h1 className="premium-page-title">
            {service?.name ?? `Solicitud de servicio ${request.serviceId}`}
          </h1>
          <CardDescription>
            Técnico asignado: {technician?.name ?? request.technicianId}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <h2 className="text-sm font-semibold text-on-surface">Descripción del problema</h2>
            <p className="text-sm leading-relaxed text-on-surface-variant">{request.description}</p>
          </div>

          <div className="rounded-xl bg-surface-container-low p-4 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-on-surface">
              <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>
                {muniName}, {deptName}
              </span>
            </p>
            {request.location.address ? (
              <p className="mt-1 text-xs text-on-surface-variant">
                Dirección registrada: {request.location.address}
              </p>
            ) : null}
          </div>

          {canCancel ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/60 pt-4">
              <p className="text-xs text-on-surface-variant">
                Puedes cancelar la solicitud antes de que el técnico inicie el trabajo.
              </p>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setConfirmCancelOpen(true)}
                disabled={isCancelling}
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                <span>Cancelar solicitud</span>
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Status Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Seguimiento de estados</CardTitle>
        </CardHeader>
        <CardContent>
          <RequestStatusTimeline history={request.statusHistory} />
        </CardContent>
      </Card>

      {/* Rating & Review */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Calificación del servicio</CardTitle>
          <CardDescription>
            Tu reseña ayuda a otros clientes a elegir técnicos confiables.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {review ? (
            <div className="space-y-2 rounded-xl bg-surface-container-low p-4">
              <div className="flex items-center justify-between gap-2">
                <RatingStars rating={review.rating} size="md" />
                {review.createdAt ? (
                  <span className="text-xs text-on-surface-variant">
                    {new Date(review.createdAt).toLocaleDateString('es-CO')}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-on-surface-variant">
                {review.comment ?? 'Calificación enviada sin comentario adicional.'}
              </p>
            </div>
          ) : reviewSaved ? (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>¡Gracias! Tu calificación fue registrada correctamente.</span>
            </div>
          ) : canReview ? (
            <form onSubmit={(e) => void handleReviewSubmit(e)} noValidate className="space-y-4">
              <div className="space-y-2">
                <Label>
                  Calificación (1 a 5 estrellas) <span aria-hidden="true">*</span>
                </Label>
                <div
                  role="radiogroup"
                  aria-label="Selecciona tu calificación en estrellas"
                  className="flex items-center gap-1.5"
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const checked = rating === starValue;
                    const filled = starValue <= rating;
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        aria-label={`${starValue} ${starValue === 1 ? 'estrella' : 'estrellas'}`}
                        onClick={() => {
                          setRating(starValue);
                          if (reviewError) setReviewError(null);
                        }}
                        className="cursor-pointer rounded-lg p-1.5 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <Star
                          className={cn(
                            'h-7 w-7',
                            filled
                              ? 'fill-amber-400 text-amber-500'
                              : 'fill-transparent text-outline-variant',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="review-comment">Comentario opcional</Label>
                <Textarea
                  id="review-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={500}
                  placeholder="Cuéntanos cómo fue la puntualidad y calidad del servicio."
                />
              </div>

              {reviewError ? <p className="text-xs font-medium text-error">{reviewError}</p> : null}

              <Button type="submit" disabled={isSubmittingReview}>
                {isSubmittingReview ? 'Enviando calificación...' : 'Enviar calificación'}
              </Button>
            </form>
          ) : (
            <p className="text-sm text-on-surface-variant">
              Podrás calificar al técnico una vez que el servicio haya sido marcado como finalizado.
            </p>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmCancelOpen}
        onOpenChange={setConfirmCancelOpen}
        title="¿Cancelar esta solicitud?"
        description="La solicitud pasará a estado Cancelada y no podrá reanudarse. Esta acción queda registrada en el historial."
        confirmLabel="Sí, cancelar solicitud"
        cancelLabel="Mantener solicitud"
        destructive
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
