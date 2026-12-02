import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MapPin, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { DivipolaSelector } from '@/components/domain/DivipolaSelector';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import {
  CatalogSearch,
  MarketplaceServiceCard,
  TradeIllustration,
} from '@/components/domain/PremiumMarketplace';
import { TechnicianCard } from '@/components/domain/TechnicianCard';
import { Button } from '@/components/ui/button';
import type { ServicesCatalogPageProps, ServicesFilters } from '@/contracts/public.contract';
import { normalizeSearch } from '@/lib/marketplace';

const emptyFilters: ServicesFilters = { categoryId: '', departmentCode: '', municipalityCode: '' };

function ServiceSearchForm({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (value: string) => void;
}) {
  const [draft, setDraft] = useState(query);
  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(draft.trim());
  }
  return (
    <form role="search" aria-label="Buscar en el catálogo" onSubmit={submit}>
      <CatalogSearch
        id="catalog-search"
        label="Buscar por nombre de servicio o categoría"
        value={draft}
        onChange={setDraft}
        action="Buscar"
        placeholder="Ej. luminarias o plomería"
      />
    </form>
  );
}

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
  const [searchParams, setSearchParams] = useSearchParams();
  const [localFilters, setLocalFilters] = useState<ServicesFilters>({
    ...emptyFilters,
    categoryId: searchParams.get('categoryId') ?? '',
  });
  const activeFilters = filters ?? localFilters;
  const query = (searchParams.get('q') ?? '').slice(0, 100);
  const activeCategories = categories.filter((category) => category.active);
  const categoriesById = new Map(activeCategories.map((category) => [category.id, category]));
  const queryTerms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const filteredServices = services.filter((service) => {
    if (
      !service.active ||
      (activeFilters.categoryId && service.categoryId !== activeFilters.categoryId)
    )
      return false;
    const text = normalizeSearch(
      [service.name, service.description, categoriesById.get(service.categoryId)?.name].join(' '),
    );
    return queryTerms.every((term) => text.includes(term));
  });

  function updateFilters(patch: Partial<ServicesFilters>) {
    const next = { ...activeFilters, ...patch };
    if (!filters) setLocalFilters(next);
    onFiltersChange?.(next);
  }

  function updateQuery(value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('q', value);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  }

  function resetFilters() {
    if (!filters) setLocalFilters(emptyFilters);
    if (onFiltersChange) onFiltersChange(emptyFilters, '');
    else updateQuery('');
  }

  return (
    <div className="market-stack market-catalog">
      <section className="market-catalog-intro" aria-labelledby="catalog-title">
        <Link className="market-text-link market-back" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Inicio
        </Link>
        <h1 id="catalog-title">Catálogo de servicios y técnicos</h1>
        <p>Encuentra el servicio que necesitas y busca técnicos por especialidad y ubicación.</p>
        <ServiceSearchForm key={query} query={query} onSearch={updateQuery} />
      </section>

      <div className="market-catalog-filters">
        <section aria-label="Filtrar por categoría">
          <div className="market-filter-title">
            <SlidersHorizontal size={17} aria-hidden="true" /> Categorías
          </div>
          <div className="market-chips">
            {[{ id: '', name: 'Todas' }, ...activeCategories].map((category) => (
              <button
                className="market-chip"
                type="button"
                key={category.id}
                aria-pressed={activeFilters.categoryId === category.id}
                onClick={() => updateFilters({ categoryId: category.id })}
              >
                {category.name}
              </button>
            ))}
          </div>
        </section>
      </div>

      <ErrorBanner error={error} onRetry={onRetry} />
      {isLoading && <LoadingState label="Cargando servicios y técnicos..." rows={3} />}
      {!isLoading && !error && (
        <section className="market-section" aria-labelledby="services-list-heading">
          <div className="market-section-head">
            <div>
              <h2 id="services-list-heading">
                Servicios disponibles <small>({filteredServices.length})</small>
              </h2>
              {query && <p role="status">Resultados del catálogo para «{query}»</p>}
            </div>
            <a className="market-text-link" href="#technicians-list-heading">
              Ir a técnicos
            </a>
          </div>
          {filteredServices.length === 0 ? (
            <EmptyState
              icon={<TradeIllustration />}
              title="No hay servicios activos para este filtro"
              description="Prueba con otro término, selecciona otra categoría o limpia los filtros."
            />
          ) : (
            <div className="market-service-grid">
              {filteredServices.map((service) => (
                <MarketplaceServiceCard
                  key={service.id}
                  service={service}
                  category={categoriesById.get(service.categoryId)}
                />
              ))}
            </div>
          )}
        </section>
      )}
      <section className="market-section" aria-labelledby="technicians-list-heading">
        <div className="market-section-head">
          <div>
            <h2 id="technicians-list-heading">Técnicos disponibles</h2>
            <p>Resultados según categoría y ubicación.</p>
          </div>
        </div>
        <section className="market-geography" aria-labelledby="geo-title">
          <div className="market-geo-head">
            <h3 id="geo-title" className="market-filter-title">
              <MapPin size={17} aria-hidden="true" /> Ubicación de los técnicos
            </h3>
            <button type="button" className="market-text-link" onClick={resetFilters}>
              <RotateCcw size={15} aria-hidden="true" /> Limpiar filtros
            </button>
          </div>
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
        </section>
        {!isLoading &&
          !error &&
          (technicians.length === 0 ? (
            <EmptyState
              icon={<TradeIllustration />}
              title="Sin técnicos encontrados"
              description="Prueba con un municipio o una categoría diferente."
              action={
                <Button type="button" variant="secondary" onClick={resetFilters}>
                  Mostrar todos
                </Button>
              }
            />
          ) : (
            <div className="market-service-grid">
              {technicians.map((tech) => (
                <TechnicianCard key={tech.id} technician={tech} categories={activeCategories} />
              ))}
            </div>
          ))}
        {!isLoading && !error && pagination && (pagination.page > 1 || pagination.canGoNext) && (
          <nav aria-label="Páginas de técnicos" className="market-pagination">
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
        )}
      </section>
    </div>
  );
}
