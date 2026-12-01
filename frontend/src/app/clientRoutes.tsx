import { useCallback, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contracts/auth.contract';
import type { ClientRequestFilter } from '@/contracts/client.contract';
import { objectIdSchema } from '@/contracts/requests.contract';
import type { ServicesFilters } from '@/contracts/public.contract';
import type { ReviewDto, ServiceRequestDto } from '@/contracts/types';
import {
  useClientRequest,
  useManualRequestOptions,
  usePersonalProfile,
  useRequestHistory,
} from '@/hooks/useClientModule';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useCategories } from '@/hooks/usePublicCatalog';
import { ClientDashboardPage } from '@/pages/client/ClientDashboardPage';
import { ClientProfilePage } from '@/pages/client/ClientProfilePage';
import { ClientRequestDetailPage } from '@/pages/client/ClientRequestDetailPage';
import { ClientRequestsPage } from '@/pages/client/ClientRequestsPage';
import { NewRequestPage } from '@/pages/client/NewRequestPage';
import { catalogApi } from '@/services/catalog.api';

const listServices = (signal: AbortSignal) => catalogApi.services(undefined, signal);
const pageSize = 20;

export function ClientDashboardRoute() {
  const { user } = useAuth();
  const history = useRequestHistory({ limit: pageSize });
  const categories = useCategories();
  const services = useApiQuery(listServices);

  return (
    <ClientDashboardPage
      user={user}
      categories={categories.data ?? []}
      services={services.data ?? []}
      requests={history.data ?? undefined}
      isLoading={
        history.status === 'loading' ||
        categories.status === 'loading' ||
        services.status === 'loading'
      }
      error={history.error ?? categories.error ?? services.error}
      onRetry={() => {
        if (history.status === 'error') history.retry();
        if (categories.status === 'error') categories.retry();
        if (services.status === 'error') services.retry();
      }}
    />
  );
}

export function ClientProfileRoute() {
  const { profile, save } = usePersonalProfile();
  return (
    <ClientProfilePage
      user={profile.data}
      isLoading={profile.status === 'loading'}
      isSubmitting={save.busy}
      error={save.error?.message ?? profile.error}
      onRetry={profile.status === 'error' ? profile.retry : undefined}
      onSubmit={async (input) => (await save.run(input)).ok}
    />
  );
}

export function ClientHistoryRoute() {
  const [statusFilter, setStatusFilter] = useState<ClientRequestFilter>('ALL');
  const [page, setPage] = useState(1);
  const status = statusFilter === 'ALL' || statusFilter === 'OPEN' ? undefined : statusFilter;
  const history = useRequestHistory({ status, page, limit: pageSize });
  const services = useApiQuery(listServices);

  return (
    <ClientRequestsPage
      requests={history.data ?? []}
      services={services.data ?? []}
      isLoading={history.status === 'loading'}
      error={history.error}
      statusFilter={statusFilter}
      onStatusFilterChange={(value) => {
        setStatusFilter(value);
        setPage(1);
      }}
      page={page}
      hasNextPage={history.data?.length === pageSize}
      onPageChange={setPage}
      onRetry={history.retry}
    />
  );
}

export function ClientNewRequestRoute() {
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<ServicesFilters>(() => {
    const candidate = objectIdSchema.safeParse(params.get('categoryId'));
    return {
      categoryId: candidate.success ? candidate.data : '',
      departmentCode: '',
      municipalityCode: '',
    };
  });
  const [created, setCreated] = useState<ServiceRequestDto | null>(null);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const { categories, options, submit } = useManualRequestOptions(
    filters.categoryId,
    filters.departmentCode,
    filters.municipalityCode,
  );
  const failure = submit.error;
  const submissionUncertain = !!(
    failure &&
    (failure.kind === 'network' ||
      failure.kind === 'invalid-response' ||
      failure.kind === 'aborted' ||
      (failure.status ?? 0) >= 500)
  );

  return (
    <NewRequestPage
      categories={categories.data ?? []}
      services={options.data?.services ?? []}
      technicians={options.data?.technicians ?? []}
      isAiDisabled
      isLoadingCatalog={categories.status === 'loading' || options.status === 'loading'}
      isSubmitting={submit.busy}
      submissionUncertain={submissionUncertain}
      error={
        submissionUncertain
          ? null
          : (selectionError ?? submit.error?.message ?? categories.error ?? options.error)
      }
      createdRequest={created}
      onFiltersChange={(next) => {
        setSelectionError(null);
        setFilters(next);
      }}
      onRetry={() => {
        if (categories.status === 'error') categories.retry();
        if (options.status === 'error') options.retry();
      }}
      onSubmit={async ({
        categoryId,
        serviceId,
        technicianId,
        description,
        departmentCode,
        municipalityCode,
        address,
      }) => {
        if (created || submissionUncertain) return;
        setSelectionError(null);
        const validService = options.data?.services.some(
          (service) =>
            service.id === serviceId && service.categoryId === categoryId && service.active,
        );
        const validTechnician = options.data?.technicians.some(
          (technician) => technician.id === technicianId && technician.available === true,
        );
        if (!validService || !validTechnician) {
          setSelectionError('Confirma el servicio y el técnico de la selección actual.');
          return;
        }
        const result = await submit.run(
          {
            serviceId,
            technicianId,
            description,
            location: { departmentCode, municipalityCode, address },
          },
          crypto.randomUUID(),
        );
        if (result.ok) setCreated(result.data);
      }}
    />
  );
}

export function ClientDetailRoute() {
  const { id = '' } = useParams();
  return <ClientDetail key={id} id={id} />;
}

function ClientDetail({ id }: { id: string }) {
  const { request, allowCancel, allowReview, cancel, review } = useClientRequest(id);
  const [sentReview, setSentReview] = useState<ReviewDto | null>(null);
  const services = useApiQuery(listServices);
  const technicianId = request.data?.technicianId;
  const loadTechnician = useCallback(
    (signal: AbortSignal) =>
      technicianId ? catalogApi.technician(technicianId, signal) : Promise.resolve(null),
    [technicianId],
  );
  const technician = useApiQuery(loadTechnician);

  return (
    <ClientRequestDetailPage
      request={request.data}
      service={services.data?.find(({ id: serviceId }) => serviceId === request.data?.serviceId)}
      technician={technician.data}
      review={sentReview}
      canCancel={allowCancel}
      canReview={allowReview}
      isLoading={request.status === 'loading'}
      isCancelling={cancel.busy}
      isSubmittingReview={review.busy}
      error={request.error}
      actionError={cancel.error?.message ?? review.error?.message}
      onRetry={request.retry}
      onCancel={async () => {
        await cancel.run();
      }}
      onSubmitReview={async (_requestId, values) => {
        const result = await review.run(values);
        if (result.ok) setSentReview(result.data);
        return result.ok;
      }}
    />
  );
}
