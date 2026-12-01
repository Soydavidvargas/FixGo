import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Layers, RotateCcw } from 'lucide-react';
import { DivipolaSelector } from '@/components/domain/DivipolaSelector';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { TechnicianCard } from '@/components/domain/TechnicianCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ServicesCatalogPageProps, ServicesFilters } from '@/contracts/public.contract';
import { cn } from '@/lib/utils';

export function ServicesCatalogPage({
  categories = [],
  services = [],
  technicians = [],
  isLoading = false,
  error = null,
  filters,
  onFiltersChange,
  onRetry,
  pagination,
}: ServicesCatalogPageProps) {
  const [searchParams] = useSearchParams();
  const [localFilters, setLocalFilters] = useState<ServicesFilters>({
    categoryId: searchParams.get('categoryId') ?? '',
    departmentCode: '',
    municipalityCode: '',
  });

  const activeFilters = filters ?? localFilters;
  const searchHint = searchParams.get('q');

  const updateFilters = (patch: Partial<ServicesFilters>) => {
    const next: ServicesFilters = { ...activeFilters, ...patch };
    if (!filters) {
      setLocalFilters(next);
    }
    onFiltersChange?.(next);
  };

  const resetFilters = () => {
    const empty: ServicesFilters = { categoryId: '', departmentCode: '', municipalityCode: '' };
    if (!filters) {
      setLocalFilters(empty);
    }
    onFiltersChange?.(empty);
  };

  const activeCategories = categories.filter((c) => c.active);
  const filteredServices = services.filter(
    (s) => s.active && (!activeFilters.categoryId || s.categoryId === activeFilters.categoryId),
  );

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Catálogo de servicios y técnicos
        </h1>
        <p className="text-sm text-on-surface-variant">
          Explora categorías activas y encuentra técnicos disponibles en tu municipio.
        </p>
        {searchHint ? (
          <p className="text-xs text-primary">
            Búsqueda iniciada para: <span className="font-semibold">“{searchHint}”</span>
          </p>
        ) : null}
      </div>

      {/* Category Chips Filter */}
      <section aria-label="Filtrar por categoría" className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => updateFilters({ categoryId: '' })}
            className={cn(
              'min-h-10 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
              activeFilters.categoryId === ''
                ? 'border-primary bg-primary text-on-primary'
                : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low',
            )}
          >
            Todas las categorías
          </button>
          {activeCategories.map((cat) => {
            const selected = activeFilters.categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selected}
                onClick={() => updateFilters({ categoryId: cat.id })}
                className={cn(
                  'min-h-10 cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                  selected
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low',
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Geographic DIVIPOLA Filter */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Filter className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Filtro geográfico DIVIPOLA</span>
            </CardTitle>
            <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Limpiar filtros</span>
            </Button>
          </div>
          <CardDescription>
            Filtra por departamento y municipio colombiano para ver técnicos con cobertura local.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DivipolaSelector
            idPrefix="catalog-filter"
            resetMunicipalityOnDepartmentChange={false}
            departmentCode={activeFilters.departmentCode}
            municipalityCode={activeFilters.municipalityCode}
            onDepartmentChange={(departmentCode) =>
              updateFilters({ departmentCode, municipalityCode: '' })
            }
            onMunicipalityChange={(municipalityCode) => updateFilters({ municipalityCode })}
          />
        </CardContent>
      </Card>

      <ErrorBanner error={error} onRetry={onRetry} />

      {isLoading ? (
        <LoadingState label="Cargando servicios y técnicos..." rows={3} />
      ) : (
        <>
          {/* Services List */}
          <section aria-labelledby="services-list-heading" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="services-list-heading" className="text-xl font-bold text-on-surface">
                Servicios disponibles ({filteredServices.length})
              </h2>
            </div>

            {filteredServices.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6" />}
                title="No hay servicios activos para este filtro"
                description="Prueba seleccionando otra categoría o limpia los filtros para ver todo el catálogo."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredServices.map((service) => {
                  const categoryName =
                    activeCategories.find((c) => c.id === service.categoryId)?.name ?? 'Servicio';
                  return (
                    <Card key={service.id}>
                      <CardHeader>
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <Badge variant="secondary">{categoryName}</Badge>
                        </div>
                        <CardTitle className="text-base">{service.name}</CardTitle>
                        <CardDescription>
                          {service.description ?? 'Servicio disponible bajo solicitud en FixGo.'}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <Button asChild variant="secondary" size="sm" className="w-full">
                          <Link
                            to={`/client/requests/new?categoryId=${encodeURIComponent(service.categoryId)}&serviceId=${encodeURIComponent(service.id)}`}
                          >
                            Solicitar este servicio
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* Technicians Grid */}
          <section aria-labelledby="technicians-list-heading" className="space-y-4">
            <h2 id="technicians-list-heading" className="text-xl font-bold text-on-surface">
              Técnicos disponibles
            </h2>

            {technicians.length === 0 ? (
              <EmptyState
                title="Sin técnicos encontrados"
                description="No encontramos técnicos disponibles con los filtros actuales. Intenta ampliar el municipio o la categoría."
                action={
                  <Button type="button" variant="secondary" onClick={resetFilters}>
                    Mostrar todos
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
                {technicians.map((tech) => (
                  <TechnicianCard key={tech.id} technician={tech} categories={activeCategories} />
                ))}
              </div>
            )}
            {pagination && (pagination.page > 1 || pagination.canGoNext) ? (
              <nav aria-label="Páginas de técnicos" className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => pagination.goTo(pagination.page - 1)}
                >
                  Anterior
                </Button>
                <span>Página {pagination.page}</span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!pagination.canGoNext}
                  onClick={() => pagination.goTo(pagination.page + 1)}
                >
                  Siguiente
                </Button>
              </nav>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
