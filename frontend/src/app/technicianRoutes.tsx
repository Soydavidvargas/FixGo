import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { TechnicianRequestFilter } from '@/contracts/technician.contract';
import { technicianUpdateSchema } from '@/contracts/technician.api.contract';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useRequestHistory } from '@/hooks/useClientModule';
import { useTechnicianProfile, useTechnicianRequest } from '@/hooks/useTechnicianModule';
import { TechnicianDashboardPage } from '@/pages/technician/TechnicianDashboardPage';
import { TechnicianProfilePage } from '@/pages/technician/TechnicianProfilePage';
import { TechnicianRequestDetailPage } from '@/pages/technician/TechnicianRequestDetailPage';
import { TechnicianRequestsPage } from '@/pages/technician/TechnicianRequestsPage';
import { catalogApi } from '@/services/catalog.api';
import { requestsApi } from '@/services/requests.api';
import type { ServiceRequestDto } from '@/contracts/types';

const pageSize = 20;
const getServices = (signal: AbortSignal) => catalogApi.services(undefined, signal);
const terminal = new Set(['COMPLETED', 'REJECTED', 'CANCELLED']);

async function requestPage(filter: TechnicianRequestFilter, page: number, signal: AbortSignal) {
  if (filter !== 'HISTORY') {
    const rows = await requestsApi.list(
      { page, limit: pageSize, status: filter === 'ALL' ? undefined : filter },
      signal,
    );
    return { rows, hasNext: rows.length === pageSize };
  }

  const matches: ServiceRequestDto[] = [];
  for (let sourcePage = 1; matches.length <= page * pageSize; sourcePage++) {
    const rows = await requestsApi.list({ page: sourcePage, limit: 100 }, signal);
    matches.push(...rows.filter((row) => terminal.has(row.status)));
    if (rows.length < 100) break;
  }
  return {
    rows: matches.slice((page - 1) * pageSize, page * pageSize),
    hasNext: matches.length > page * pageSize,
  };
}

function availabilityInput(profile: ReturnType<typeof useTechnicianProfile>['profile']['data']) {
  return technicianUpdateSchema.safeParse({
    specialtyIds: profile?.specialtyIds,
    departmentCode: profile?.departmentCode,
    municipalityCode: profile?.municipalityCode,
    available: profile?.available,
    bio: profile?.bio,
    experienceYears: profile?.experienceYears,
  });
}

export function TechnicianDashboardRoute() {
  const { profile, reviews, save } = useTechnicianProfile();
  const history = useRequestHistory({ limit: pageSize });
  const services = useApiQuery(getServices);
  const availability = availabilityInput(profile.data);

  return (
    <TechnicianDashboardPage
      profile={profile.data}
      requests={history.data ?? undefined}
      reviews={reviews.data ?? []}
      services={services.data ?? []}
      isLoading={profile.status === 'loading' || history.status === 'loading'}
      isTogglingAvailability={save.busy}
      error={save.error?.message ?? profile.error ?? history.error ?? reviews.error}
      onRetry={() => {
        if (profile.status === 'error') profile.retry();
        if (history.status === 'error') history.retry();
        if (reviews.status === 'error') reviews.retry();
      }}
      onToggleAvailability={
        availability.success
          ? async (available) => {
              await save.run({ ...availability.data, available });
            }
          : undefined
      }
    />
  );
}

export function TechnicianProfileRoute() {
  const { profile, specialties, save } = useTechnicianProfile();
  return (
    <TechnicianProfilePage
      profile={profile.data}
      categories={specialties.data ?? []}
      isLoading={profile.status === 'loading' || specialties.status === 'loading'}
      isSubmitting={save.busy}
      error={save.error?.message ?? profile.error ?? specialties.error}
      onRetry={() => {
        if (profile.status === 'error') profile.retry();
        if (specialties.status === 'error') specialties.retry();
      }}
      onSubmit={async (values) => (await save.run(values)).ok}
    />
  );
}

export function TechnicianHistoryRoute() {
  const [filter, setFilter] = useState<TechnicianRequestFilter>('ALL');
  const [page, setPage] = useState(1);
  const load = useCallback(
    (signal: AbortSignal) => requestPage(filter, page, signal),
    [filter, page],
  );
  const history = useApiQuery(load);
  const services = useApiQuery(getServices);

  return (
    <TechnicianRequestsPage
      requests={history.data?.rows ?? []}
      services={services.data ?? []}
      isLoading={history.status === 'loading'}
      error={history.error}
      statusFilter={filter}
      onStatusFilterChange={(next) => {
        setFilter(next);
        setPage(1);
      }}
      page={page}
      hasNextPage={history.data?.hasNext ?? false}
      onPageChange={setPage}
      onRetry={history.retry}
    />
  );
}

export function TechnicianDetailRoute() {
  const { id = '' } = useParams();
  return <TechnicianDetail id={id} key={id} />;
}

function TechnicianDetail({ id }: { id: string }) {
  const { request, actions, transition } = useTechnicianRequest(id);
  const services = useApiQuery(getServices);
  return (
    <TechnicianRequestDetailPage
      request={request.data}
      service={services.data?.find(({ id: serviceId }) => serviceId === request.data?.serviceId)}
      allowedActions={actions}
      isLoading={request.status === 'loading'}
      isUpdatingStatus={transition.busy}
      error={request.error}
      actionError={transition.error?.message}
      onRetry={request.retry}
      onTransitionStatus={async (_id, action) => (await transition.run(action)).ok}
    />
  );
}
