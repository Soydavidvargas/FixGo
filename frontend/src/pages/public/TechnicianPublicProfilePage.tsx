import { Link } from 'react-router-dom';
import { ArrowLeft, Briefcase, MapPin, MessageSquare } from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { RatingStars } from '@/components/domain/RatingStars';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { TechnicianPublicProfilePageProps } from '@/contracts/public.contract';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';

export function TechnicianPublicProfilePage({
  technician = null,
  categories = [],
  reviews = [],
  isLoading = false,
  error = null,
  onRetry,
}: TechnicianPublicProfilePageProps) {
  if (isLoading) {
    return <LoadingState label="Cargando perfil del técnico..." rows={3} />;
  }

  if (error) {
    return (
      <div className="space-y-4">
        <ErrorBanner error={error} onRetry={onRetry} />
        <Button asChild variant="secondary">
          <Link to="/services">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver al catálogo</span>
          </Link>
        </Button>
      </div>
    );
  }

  if (!technician) {
    return (
      <EmptyState
        title="Técnico no encontrado"
        description="El perfil profesional solicitado no está disponible o no existe."
        action={
          <Button asChild>
            <Link to="/services">Explorar técnicos disponibles</Link>
          </Button>
        }
      />
    );
  }

  const categoryMap = new Map(categories.map((cat) => [cat.id, cat.name]));
  const specialties = (technician.specialtyIds ?? [])
    .map((id) => categoryMap.get(id))
    .filter((name): name is string => Boolean(name));

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
      : null;

  const hasLocation = Boolean(technician.departmentCode || technician.municipalityCode);
  const deptName = technician.departmentCode ? getDepartmentName(technician.departmentCode) : '';
  const muniName = technician.municipalityCode
    ? getMunicipalityName(technician.municipalityCode)
    : '';
  const locationText = !hasLocation
    ? 'Ubicación aún no registrada'
    : muniName && deptName && muniName !== deptName
      ? `Cobertura en ${muniName}, ${deptName}`
      : `Cobertura en ${muniName || deptName}`;

  const availabilityLabel =
    technician.available === undefined
      ? 'Perfil por completar'
      : technician.available
        ? 'Disponible para solicitudes'
        : 'No disponible';

  return (
    <div className="space-y-8 pb-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-3">
          <Link to="/services">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver al catálogo</span>
          </Link>
        </Button>
      </div>

      {/* Header & Summary Card (Stitch 14) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={technician.available === true ? 'success' : 'outline'}>
                    {availabilityLabel}
                  </Badge>
                  {averageRating !== null ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface">
                      <RatingStars rating={averageRating} />
                      <span className="tabular-nums">
                        {averageRating.toFixed(1)} · {reviews.length}{' '}
                        {reviews.length === 1 ? 'reseña visible' : 'reseñas visibles'}
                      </span>
                    </span>
                  ) : null}
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
                  {technician.name}
                </h1>
                <p className="inline-flex items-center gap-1.5 text-sm text-on-surface-variant">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{locationText}</span>
                </p>
              </div>
            </div>

            {specialties.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {specialties.map((spec) => (
                  <Badge key={spec} variant="secondary">
                    {spec}
                  </Badge>
                ))}
              </div>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-on-surface">Presentación profesional</h2>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                {technician.bio && technician.bio.trim().length > 0
                  ? technician.bio
                  : 'Especialista registrado en la plataforma FixGo.'}
              </p>
            </div>

            {typeof technician.experienceYears === 'number' ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-surface-container-low px-4 py-2.5 text-sm font-medium text-on-surface">
                <Briefcase className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>{technician.experienceYears} años de experiencia declarada</span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Action Sidebar */}
        <Card className="h-fit lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base">Solicitar servicio con {technician.name}</CardTitle>
            <CardDescription>
              Tu dirección exacta permanece privada hasta que el técnico acepte la solicitud.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="space-y-2 text-xs text-on-surface-variant">
              <li>1. Describe el problema y elige el servicio compatible.</li>
              <li>2. Confirma tu ubicación y envía la solicitud.</li>
              <li>3. Haz seguimiento de estado desde tu panel de cliente.</li>
            </ol>
            {technician.available === true ? (
              <Button asChild className="w-full" size="lg">
                <Link to={`/client/requests/new?technicianId=${encodeURIComponent(technician.id)}`}>
                  Solicitar servicio con este técnico
                </Link>
              </Button>
            ) : (
              <Button type="button" className="w-full" size="lg" disabled>
                {technician.available === undefined
                  ? 'Perfil profesional por completar'
                  : 'Técnico no disponible'}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Public Reviews */}
      <section aria-labelledby="reviews-heading" className="space-y-4">
        <h2 id="reviews-heading" className="text-xl font-bold text-on-surface">
          Reseñas mostradas ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title="Aún no hay reseñas públicas"
            description="Las calificaciones de clientes aparecen cuando finalizan un servicio."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((review) => (
              <Card key={review.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <RatingStars rating={review.rating} />
                    {review.createdAt ? (
                      <span className="text-xs text-on-surface-variant">
                        {new Date(review.createdAt).toLocaleDateString('es-CO')}
                      </span>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-on-surface-variant">
                    {review.comment && review.comment.trim().length > 0
                      ? review.comment
                      : 'Servicio calificado sin comentario adicional.'}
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
