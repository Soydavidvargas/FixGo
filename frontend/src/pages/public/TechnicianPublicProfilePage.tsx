import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Briefcase, MapPin, ShieldCheck } from 'lucide-react';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { TechnicianAvatar, TradeIllustration } from '@/components/domain/PremiumMarketplace';
import { RatingStars } from '@/components/domain/RatingStars';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { TechnicianPublicProfilePageProps } from '@/contracts/public.contract';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';

export function TechnicianPublicProfilePage({
  technician = null,
  categories = [],
  reviews = [],
  isLoading = false,
  error = null,
  onRetry,
  isLoadingReviews = false,
  reviewsError = null,
  onRetryReviews,
}: TechnicianPublicProfilePageProps) {
  if (isLoading) return <LoadingState label="Cargando perfil del técnico..." rows={3} />;

  const back = (
    <Link className="market-text-link market-back" to="/services">
      <ArrowLeft size={17} aria-hidden="true" /> Volver al catálogo
    </Link>
  );
  if (error)
    return (
      <div className="market-section">
        {back}
        <ErrorBanner error={error} onRetry={onRetry} />
      </div>
    );
  if (!technician) {
    return (
      <EmptyState
        headingAs="h1"
        icon={<TradeIllustration />}
        title="Técnico no encontrado"
        description="El perfil profesional solicitado no está disponible o no existe."
        action={back}
      />
    );
  }

  const names = new Map(categories.map((category) => [category.id, category.name]));
  const specialties = (technician.specialtyIds ?? []).flatMap((id) => {
    const name = names.get(id);
    return name ? [{ id, name }] : [];
  });
  const department = technician.departmentCode ? getDepartmentName(technician.departmentCode) : '';
  const municipality = technician.municipalityCode
    ? getMunicipalityName(technician.municipalityCode)
    : '';
  const location = [...new Set([municipality, department].filter(Boolean))].join(', ');
  const availability =
    technician.available === undefined
      ? 'Perfil por completar'
      : technician.available
        ? 'Disponible para solicitudes'
        : 'No disponible';

  return (
    <div className="market-profile market-stack">
      {back}
      <section className="market-profile-header" aria-labelledby="profile-title">
        <div className="market-profile-cover">
          <TechnicianAvatar name={technician.name} portrait />
        </div>
        <div className="market-profile-heading">
          <div>
            <p className="market-eyebrow">Perfil profesional</p>
            <h1 id="profile-title">{technician.name}</h1>
            <p className="market-profile-location">
              <MapPin size={19} aria-hidden="true" />{' '}
              {location ? 'Cobertura en ' + location : 'Ubicación aún no registrada'}
            </p>
          </div>
          <Badge variant={technician.available === true ? 'success' : 'outline'}>
            {availability}
          </Badge>
        </div>
      </section>

      <div className="market-profile-grid">
        <section className="market-panel" aria-labelledby="about-profile">
          <h2 id="about-profile">Presentación profesional</h2>
          <p>{technician.bio?.trim() || 'El técnico aún no ha publicado su presentación.'}</p>
          {specialties.length > 0 && (
            <ul className="market-specialties" aria-label="Especialidades">
              {specialties.map((specialty) => (
                <li key={specialty.id}>{specialty.name}</li>
              ))}
            </ul>
          )}
          {typeof technician.experienceYears === 'number' && (
            <p className="market-profile-location">
              <Briefcase size={18} aria-hidden="true" /> {technician.experienceYears} años de
              experiencia declarada
            </p>
          )}
        </section>
        <section className="market-panel market-profile-action" aria-labelledby="book-profile">
          <h2 id="book-profile">Solicitar servicio</h2>
          <p>
            Describe el problema y selecciona un servicio compatible. Podrás seguir la solicitud en
            tu cuenta.
          </p>
          <p className="market-privacy">
            <ShieldCheck size={19} aria-hidden="true" /> Tu dirección exacta se comparte con el
            técnico cuando acepta.
          </p>
          {technician.available === true ? (
            <Link
              className="market-button market-book"
              to={'/client/requests/new?technicianId=' + encodeURIComponent(technician.id)}
            >
              Solicitar servicio con este técnico <ArrowRight size={18} aria-hidden="true" />
            </Link>
          ) : (
            <Button type="button" className="w-full" size="lg" disabled>
              {technician.available === undefined
                ? 'Perfil profesional por completar'
                : 'Técnico no disponible'}
            </Button>
          )}
        </section>
      </div>

      <section className="market-section" aria-labelledby="reviews-heading">
        <div className="market-section-head">
          <h2 id="reviews-heading">
            {isLoadingReviews || reviewsError
              ? 'Reseñas públicas'
              : 'Reseñas mostradas (' + reviews.length + ')'}
          </h2>
        </div>
        {isLoadingReviews && <LoadingState label="Cargando reseñas..." rows={2} />}
        <ErrorBanner error={reviewsError} onRetry={onRetryReviews} />
        {!isLoadingReviews &&
          !reviewsError &&
          (reviews.length === 0 ? (
            <EmptyState
              icon={<TradeIllustration />}
              title="Aún no hay reseñas públicas"
              description="Las calificaciones de clientes aparecen cuando finalizan un servicio."
            />
          ) : (
            <div className="market-review-grid">
              {reviews.map((review) => (
                <article className="market-panel market-review" key={review.id}>
                  <div>
                    <RatingStars rating={review.rating} />
                    {review.createdAt && (
                      <time dateTime={review.createdAt}>
                        {new Date(review.createdAt).toLocaleDateString('es-CO')}
                      </time>
                    )}
                  </div>
                  <p>{review.comment?.trim() || 'Servicio calificado sin comentario adicional.'}</p>
                </article>
              ))}
            </div>
          ))}
      </section>
    </div>
  );
}
