import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Droplets, Search, ShieldCheck, Wrench, Zap } from 'lucide-react';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { LandingPageProps } from '@/contracts/public.contract';

const CATEGORY_ICONS: Record<string, typeof Zap> = {
  electricidad: Zap,
  plomeria: Droplets,
  mantenimiento: Wrench,
};

const FAQS = [
  {
    q: '¿Cómo funciona la solicitud de un servicio en FixGo?',
    a: 'Describes tu necesidad o seleccionas manualmente una categoría activa, eliges departamento, municipio y técnico disponible, y confirmas tu solicitud.',
  },
  {
    q: '¿Cuándo se comparte mi dirección exacta con el técnico?',
    a: 'Por privacidad, tu dirección completa solo se muestra al técnico asignado después de que acepte tu solicitud.',
  },
  {
    q: '¿Puedo cancelar una solicitud si ya no necesito la visita?',
    a: 'Sí, puedes cancelar mientras la solicitud se encuentre en estado Pendiente o Aceptada, antes de iniciar el trabajo.',
  },
];

export function LandingPage({
  categories = [],
  isLoadingCategories = false,
  categoryError,
  onRetryCategories,
  onStartSearch,
  manualSearch = false,
}: LandingPageProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const visibleCategories = categories.filter((category) => category.active);

  const handleHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (onStartSearch) {
      onStartSearch(trimmed);
      return;
    }
    const target = trimmed ? `/services?q=${encodeURIComponent(trimmed)}` : '/services';
    navigate(target);
  };

  return (
    <div className="space-y-14 pb-8">
      {/* Hero Section (Stitch 26) */}
      <section
        aria-labelledby="hero-title"
        className="grid items-center gap-8 pt-4 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          <Badge variant="secondary">Servicios domiciliarios en Colombia</Badge>
          <h1
            id="hero-title"
            className="text-3xl font-bold tracking-tight text-on-surface sm:text-4xl lg:text-[40px] lg:leading-[48px]"
          >
            Encuentra al técnico que tu hogar necesita
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
            Conecta de forma directa con especialistas en electricidad, plomería y mantenimiento
            haciendo seguimiento claro desde la solicitud hasta la calificación.
          </p>

          <form
            onSubmit={handleHeroSubmit}
            className="flex flex-col gap-3 rounded-2xl border border-outline-variant/70 bg-surface-container-lowest p-3 shadow-[var(--shadow-card)] sm:flex-row sm:items-center"
          >
            {manualSearch ? (
              <p className="flex-1 px-3 text-sm text-on-surface-variant">
                Elige una categoría y filtra por ubicación.
              </p>
            ) : (
              <div className="flex-1">
                <Label htmlFor="hero-need" className="sr-only">
                  Describe qué necesitas reparar
                </Label>
                <Input
                  id="hero-need"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ej. Fuga en lavaplatos o revisión de tomacorriente"
                  className="border-0 bg-transparent shadow-none focus-visible:ring-0"
                />
              </div>
            )}
            <Button type="submit" size="lg" className="w-full sm:w-auto">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{manualSearch ? 'Elegir categoría' : 'Encontrar mi servicio'}</span>
            </Button>
          </form>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
              Categorías activas del catálogo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
              Dirección privada hasta aceptación
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-surface-container-lowest to-surface-container-low p-6">
            <div className="space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-on-primary">
                <Wrench className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-on-surface">Tu hogar, en buenas manos</h2>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                Filtra técnicos por departamento y municipio en todo el país, revisa sus reseñas
                públicas y administra el estado de cada visita en tiempo real.
              </p>
              <div className="grid gap-2 pt-2 sm:grid-cols-2">
                <Button asChild variant="secondary">
                  <Link to="/services">Explorar catálogo</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Crear cuenta</Link>
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Categories Section */}
      <section aria-labelledby="categories-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="categories-heading" className="text-2xl font-bold text-on-surface">
              Categorías especializadas
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Selecciona manualmente la especialidad que necesitas o explora técnicos locales.
            </p>
          </div>
          <Button asChild variant="link" className="px-0">
            <Link to="/services">
              Ver servicios y técnicos
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {isLoadingCategories ? <LoadingState label="Cargando categorías..." rows={2} /> : null}
        <ErrorBanner error={categoryError} onRetry={onRetryCategories} />
        {!isLoadingCategories && !categoryError && visibleCategories.length === 0 ? (
          <p className="text-sm text-on-surface-variant">No hay categorías activas disponibles.</p>
        ) : null}
        <div className="grid gap-5 md:grid-cols-3">
          {!isLoadingCategories &&
            !categoryError &&
            visibleCategories.map((category) => {
              const Icon = CATEGORY_ICONS[category.slug] ?? Wrench;
              return (
                <Card
                  key={category.id}
                  className="flex flex-col justify-between transition-shadow hover:shadow-[var(--shadow-card-hover)]"
                >
                  <CardHeader>
                    <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle>{category.name}</CardTitle>
                    <CardDescription>
                      {category.description ?? 'Descripción sin publicar.'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button asChild variant="secondary" className="w-full">
                      <Link to={`/services?categoryId=${encodeURIComponent(category.id)}`}>
                        Explorar {category.name}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
        </div>
      </section>

      {/* How It Works */}
      <section id="como-funciona" aria-labelledby="how-heading" className="space-y-6">
        <div>
          <h2 id="how-heading" className="text-2xl font-bold text-on-surface">
            ¿Cómo funciona FixGo?
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Tres pasos claros desde tu necesidad hasta la calificación del servicio.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: '01',
              title: 'Describe o elige categoría',
              body: 'Cuéntanos qué necesitas reparar o selecciona directamente la categoría y servicio activo.',
            },
            {
              step: '02',
              title: 'Elige tu técnico local',
              body: 'Filtra especialistas disponibles según tu departamento y municipio en Colombia.',
            },
            {
              step: '03',
              title: 'Seguimiento y calificación',
              body: 'Sigue cada cambio de estado desde Pendiente hasta Finalizada y califica tu experiencia.',
            },
          ].map((item) => (
            <Card key={item.step} className="bg-surface-container-low/50">
              <CardHeader>
                <span className="text-sm font-bold tracking-wider text-primary">{item.step}</span>
                <CardTitle className="text-base">{item.title}</CardTitle>
                <CardDescription>{item.body}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* Technician CTA Banner */}
      <section aria-labelledby="tech-cta-heading">
        <Card className="border-primary/20 bg-primary text-on-primary">
          <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-xl space-y-2">
              <h2 id="tech-cta-heading" className="text-2xl font-bold">
                ¿Eres técnico especialista? Trabaja con FixGo
              </h2>
              <p className="text-sm text-on-primary/90">
                Crea tu perfil profesional con tus especialidades, cobertura municipal y administra
                tu disponibilidad en todo momento.
              </p>
            </div>
            <Button
              asChild
              variant="secondary"
              size="lg"
              className="w-full shrink-0 border-0 bg-surface-container-lowest text-primary hover:bg-primary-fixed sm:w-auto"
            >
              <Link to="/register?role=TECHNICIAN">Registrarme como técnico</Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="space-y-4">
        <h2 id="faq-heading" className="text-2xl font-bold text-on-surface">
          Preguntas frecuentes
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {FAQS.map((faq) => (
            <Card key={faq.q}>
              <CardHeader>
                <CardTitle className="text-base">{faq.q}</CardTitle>
                <CardDescription className="pt-1 leading-relaxed">{faq.a}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
