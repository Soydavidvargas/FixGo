import { useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contracts/auth.contract';
import type { LoginFormValues, RegisterInput, ServicesFilters } from '@/contracts/public.contract';
import {
  TECHNICIAN_PAGE_SIZE,
  useCategories,
  usePublicCatalog,
  usePublicTechnician,
} from '@/hooks/usePublicCatalog';
import { errorMessage } from '@/lib/apiClient';
import { COLOMBIA_DEPARTMENTS, isKnownMunicipality } from '@/lib/divipola';
import { getDefaultRouteForRole } from '@/lib/roles';
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { ServicesCatalogPage } from '@/pages/public/ServicesCatalogPage';
import { TechnicianPublicProfilePage } from '@/pages/public/TechnicianPublicProfilePage';
import { authApi } from '@/services/auth.api';

function useFormMutation<Input>(perform: (input: Input) => Promise<void>) {
  const running = useRef(false);
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return {
    error,
    isSubmitting,
    async onSubmit(input: Input) {
      if (running.current) return;
      running.current = true;
      setSubmitting(true);
      setError(null);
      try {
        await perform(input);
      } catch (failure) {
        setError(errorMessage(failure));
      } finally {
        running.current = false;
        setSubmitting(false);
      }
    },
  };
}

export function LoginRoute() {
  const { login } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const form = useFormMutation(async (input: LoginFormValues) => {
    if (!login) throw new Error('No hay un proveedor de sesión');
    const user = await login(input);
    const home = getDefaultRouteForRole(user.role);
    const from: unknown = state?.from;
    const path = typeof from === 'string' ? (from.split(/[?#]/, 1)[0] ?? '') : '';
    const internal =
      typeof from === 'string' &&
      !path.includes('\\') &&
      !/%(?:2f|5c|2e)/i.test(path) &&
      !path.split('/').some((part) => part === '.' || part === '..') &&
      (path === home || path.startsWith(home + '/'));
    void navigate(internal ? from : home, { replace: true });
  });
  return <LoginPage {...form} />;
}

export function RegisterRoute() {
  const navigate = useNavigate();
  const form = useFormMutation(async (input: RegisterInput) => {
    await authApi.register(input);
    void navigate('/login', { replace: true });
  });
  return <RegisterPage {...form} />;
}

export function LandingRoute() {
  const categories = useCategories();
  const catalog = usePublicCatalog({ categoryId: '', departmentCode: '', municipalityCode: '' }, 1);
  return (
    <LandingPage
      categories={categories.data ?? []}
      isLoadingCategories={categories.status === 'loading'}
      categoryError={categories.error}
      onRetryCategories={categories.retry}
      services={catalog.data?.services}
      technicians={catalog.data?.technicians}
      isLoadingShowcase={catalog.status === 'loading'}
      showcaseError={catalog.error}
      onRetryShowcase={catalog.retry}
      manualSearch
    />
  );
}

const categoryPattern = /^[a-f\d]{24}$/i;
const knownDepartments = new Set(COLOMBIA_DEPARTMENTS.map(({ code }) => code));

function readFilters(params: URLSearchParams): ServicesFilters {
  const categoryId = params.get('categoryId') ?? '';
  const departmentCode = params.get('departmentCode') ?? '';
  const municipalityCode = params.get('municipalityCode') ?? '';
  return {
    categoryId: categoryPattern.test(categoryId) ? categoryId : '',
    departmentCode: knownDepartments.has(departmentCode) ? departmentCode : '',
    municipalityCode: isKnownMunicipality(departmentCode, municipalityCode) ? municipalityCode : '',
  };
}

export function ServicesRoute() {
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const pageParam = Number(params.get('page'));
  const page = Number.isSafeInteger(pageParam) && pageParam >= 1 ? pageParam : 1;
  const categories = useCategories();
  const catalog = usePublicCatalog(filters, page);
  return (
    <ServicesCatalogPage
      filters={filters}
      categories={categories.data ?? []}
      services={catalog.data?.services ?? []}
      technicians={catalog.data?.technicians ?? []}
      isLoading={categories.status === 'loading' || catalog.status === 'loading'}
      error={categories.error ?? catalog.error}
      pagination={{
        page,
        canGoNext:
          catalog.data?.technicians.length === TECHNICIAN_PAGE_SIZE &&
          page < Number.MAX_SAFE_INTEGER,
        goTo: (next) => {
          setParams(
            (current) => {
              const updated = new URLSearchParams(current);
              if (next > 1) updated.set('page', String(next));
              else updated.delete('page');
              return updated;
            },
            { replace: true },
          );
        },
      }}
      onRetry={() => {
        if (categories.status === 'error') categories.retry();
        if (catalog.status === 'error') catalog.retry();
      }}
      onFiltersChange={(next, query) => {
        const search = new URLSearchParams();
        for (const [key, value] of Object.entries(next)) {
          if (value) search.set(key, value);
        }
        const term = query ?? params.get('q');
        if (term) search.set('q', term);
        setParams(search, { replace: true });
      }}
    />
  );
}

export function TechnicianRoute() {
  const { id = '' } = useParams();
  const categories = useCategories();
  const { profile, reviews } = usePublicTechnician(id);
  return (
    <TechnicianPublicProfilePage
      technician={profile.data}
      categories={categories.data ?? []}
      reviews={reviews.data ?? []}
      isLoading={profile.status === 'loading'}
      error={profile.error}
      onRetry={profile.retry}
      isLoadingReviews={reviews.status === 'loading'}
      reviewsError={reviews.error}
      onRetryReviews={reviews.retry}
    />
  );
}
