import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUp, ClipboardList, MapPin, Search, ShieldCheck } from 'lucide-react';
import { LandingBackdrop, LandingPageBackdrop } from '@/components/domain/LandingBackdrop';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import {
  CatalogSearch,
  CategoryTile,
  MarketplaceServiceCard,
} from '@/components/domain/PremiumMarketplace';
import { TechnicianCard } from '@/components/domain/TechnicianCard';
import { useLandingScroll } from '@/hooks/useLandingScroll';
import { servicesUrl } from '@/lib/marketplace';
import type { LandingPageProps } from '@/contracts/public.contract';

const steps = [
  {
    icon: Search,
    title: 'Elige un servicio',
    body: 'Explora el catálogo y selecciona la categoría que necesitas.',
  },
  {
    icon: MapPin,
    title: 'Encuentra un técnico',
    body: 'Filtra por municipio y consulta los perfiles y sus reseñas.',
  },
  {
    icon: ClipboardList,
    title: 'Envía tu solicitud',
    body: 'Confirma los detalles y sigue el estado desde tu cuenta.',
  },
];

const faqs = [
  {
    q: '¿Cómo solicito un servicio?',
    a: 'Elige una categoría y un servicio, selecciona tu departamento, municipio y técnico disponible, y confirma tu solicitud.',
  },
  {
    q: '¿Cuándo se comparte mi dirección con el técnico?',
    a: 'El técnico asignado puede ver tu dirección exacta después de aceptar la solicitud.',
  },
  {
    q: '¿Puedo cancelar una solicitud?',
    a: 'Sí, mientras esté pendiente o aceptada y el técnico aún no haya iniciado el trabajo.',
  },
];

export function LandingPage({
  categories = [],
  isLoadingCategories = false,
  categoryError,
  onRetryCategories,
  onStartSearch,
  manualSearch = false,
  services = [],
  technicians = [],
  isLoadingShowcase = false,
  showcaseError,
  onRetryShowcase,
}: LandingPageProps) {
  const [query, setQuery] = useState('');
  const [motionPaused, setMotionPaused] = useState(false);
  const navigate = useNavigate();
  const { landingRef, showBackTop, backToTop } = useLandingScroll();
  const visibleCategories = categories.filter((category) => category.active);
  const featured = visibleCategories
    .flatMap((category) => {
      const service = services.find((item) => item.active && item.categoryId === category.id);
      return service ? [{ service, category }] : [];
    })
    .slice(0, 3);
  const available = technicians.filter((technician) => technician.available === true).slice(0, 3);

  function handleHeroSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (onStartSearch) onStartSearch(trimmed);
    else void navigate(servicesUrl(undefined, trimmed));
  }

  return (
    <div ref={landingRef} className="market-stack landing-page">
      <LandingPageBackdrop paused={motionPaused} />
      <section className="market-hero" aria-labelledby="hero-title">
        <div className="market-hero-copy">
          <p className="market-eyebrow">
            <MapPin size={16} aria-hidden="true" /> Servicios a domicilio en Colombia
          </p>
          <h1 id="hero-title">
            Tu hogar, en <em>buenas manos.</em>
          </h1>
          <p className="market-hero-intro">
            Encuentra especialistas en electricidad, plomería y mantenimiento para lo que tu hogar
            necesita.
          </p>
          <form onSubmit={handleHeroSubmit} role="search" aria-label="Buscar servicios">
            <CatalogSearch
              id="hero-need"
              label="Describe qué necesitas reparar"
              value={query}
              onChange={setQuery}
              action={manualSearch ? 'Buscar' : 'Encontrar mi servicio'}
              placeholder="¿Qué necesitas reparar?"
            />
          </form>
          <p className="market-privacy">
            <ShieldCheck size={17} aria-hidden="true" /> Tu dirección se comparte con el técnico
            cuando acepta.
          </p>
        </div>
        <div className="market-hero-media" aria-hidden="true">
          <img
            src="/premium/hero-1200.webp"
            srcSet="/premium/hero-640.webp 640w, /premium/hero-1200.webp 1200w"
            sizes="(max-width: 767px) 94vw, 50vw"
            alt=""
            width="1200"
            height="800"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <LandingBackdrop
          paused={motionPaused}
          onToggle={() => setMotionPaused((paused) => !paused)}
        />
      </section>

      <section aria-labelledby="categories-heading" className="market-section">
        <div className="market-section-head">
          <div>
            <h2 id="categories-heading">¿En qué te ayudamos?</h2>
            <p>Elige una categoría para empezar.</p>
          </div>
          <Link className="market-text-link" to="/services">
            Ver catálogo <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        {isLoadingCategories && <LoadingState label="Cargando categorías..." rows={2} />}
        <ErrorBanner error={categoryError} onRetry={onRetryCategories} />
        {!isLoadingCategories &&
          !categoryError &&
          (visibleCategories.length ? (
            <div className="market-categories">
              {visibleCategories.map((category) => (
                <CategoryTile key={category.id} category={category} />
              ))}
            </div>
          ) : (
            <p>No hay categorías activas disponibles.</p>
          ))}
      </section>

      <section aria-labelledby="featured-heading" className="market-section">
        <div className="market-section-head">
          <div>
            <h2 id="featured-heading">Soluciones para tu hogar</h2>
            <p>Explora una selección del catálogo activo.</p>
          </div>
          <Link className="market-text-link" to="/services">
            Todos los servicios <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        {isLoadingShowcase && <LoadingState label="Cargando servicios y técnicos..." rows={2} />}
        <ErrorBanner error={showcaseError} onRetry={onRetryShowcase} />
        {featured.length > 0 && (
          <div className="market-service-grid">
            {featured.map(({ service, category }) => (
              <MarketplaceServiceCard
                key={service.id}
                service={service}
                category={category}
                featured
              />
            ))}
          </div>
        )}
        {!isLoadingShowcase &&
          !showcaseError &&
          !isLoadingCategories &&
          !categoryError &&
          featured.length === 0 && <p>No hay servicios destacados disponibles.</p>}
      </section>

      {available.length > 0 && (
        <section className="market-section" aria-labelledby="available-heading">
          <div className="market-section-head">
            <h2 id="available-heading">Técnicos disponibles</h2>
            <Link className="market-text-link" to="/services#technicians-list-heading">
              Ver técnicos <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div className="market-service-grid">
            {available.map((technician) => (
              <TechnicianCard
                key={technician.id}
                technician={technician}
                categories={visibleCategories}
              />
            ))}
          </div>
        </section>
      )}

      <section
        className="market-how market-section"
        id="como-funciona"
        aria-labelledby="how-heading"
      >
        <div className="market-section-head">
          <h2 id="how-heading">Así funciona FixGo</h2>
        </div>
        <ol>
          {steps.map(({ icon: Icon, title, body }) => (
            <li key={title}>
              <Icon aria-hidden="true" />
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="market-join" aria-labelledby="join-heading">
        <div>
          <h2 id="join-heading">¿Trabajas en servicios a domicilio?</h2>
          <p>Crea tu perfil profesional y publica tus especialidades y tu cobertura.</p>
        </div>
        <Link className="market-button market-button-light" to="/register?role=TECHNICIAN">
          Registrarme como técnico <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>

      <section className="market-section market-faq" aria-labelledby="faq-heading">
        <div className="market-section-head">
          <h2 id="faq-heading">Preguntas frecuentes</h2>
        </div>
        <div>
          {faqs.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      {showBackTop && (
        <button
          className="landing-back-top"
          type="button"
          aria-label="Volver arriba"
          onClick={backToTop}
        >
          <ArrowUp size={22} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
