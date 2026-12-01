import { useState } from 'react';
import type { AdminRequestStatusFilter } from '@/contracts/admin.contract';
import {
  useAdminCatalog,
  useAdminMetrics,
  useAdminRequests,
  useAdminUsers,
} from '@/hooks/useAdminModule';
import { AdminCatalogPage } from '@/pages/admin/AdminCatalogPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminRequestsPage } from '@/pages/admin/AdminRequestsPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';

const pageSize = 20;

export function AdminDashboardRoute() {
  const metrics = useAdminMetrics();
  return (
    <AdminDashboardPage
      metrics={metrics.data}
      isLoading={metrics.status === 'loading'}
      error={metrics.error}
      onRetry={metrics.retry}
    />
  );
}

export function AdminUsersRoute() {
  const [page, setPage] = useState(1);
  const { users, setActive } = useAdminUsers({ page, limit: pageSize });
  return (
    <AdminUsersPage
      users={users.data ?? []}
      isLoading={users.status === 'loading'}
      error={users.error}
      actionError={setActive.error?.message}
      isUpdatingUser={setActive.busy}
      onToggleUserActive={async (id, active) => {
        await setActive.run(id, active);
      }}
      page={page}
      hasNextPage={users.data?.length === pageSize}
      onPageChange={setPage}
      onRetry={users.retry}
    />
  );
}

export function AdminCatalogRoute() {
  const { categories, services, saveCategory, saveService } = useAdminCatalog();
  return (
    <AdminCatalogPage
      categories={categories.data ?? []}
      services={services.data ?? []}
      isLoading={categories.status === 'loading' || services.status === 'loading'}
      isSaving={saveCategory.busy || saveService.busy}
      error={categories.error ?? services.error}
      actionError={saveCategory.error?.message ?? saveService.error?.message}
      onRetry={() => {
        if (categories.status === 'error') categories.retry();
        if (services.status === 'error') services.retry();
      }}
      onCreateCategory={async (values) => (await saveCategory.run(values)).ok}
      onUpdateCategory={async (id, values) => (await saveCategory.run(values, id)).ok}
      onToggleCategoryActive={async ({ id, name, slug, description }, active) => {
        await saveCategory.run({ name, slug, description: description ?? '', active }, id);
      }}
      onCreateService={async (values) => (await saveService.run(values)).ok}
      onUpdateService={async (id, values) => (await saveService.run(values, id)).ok}
      onToggleServiceActive={async ({ id, name, categoryId, description }, active) => {
        await saveService.run({ name, categoryId, description: description ?? '', active }, id);
      }}
    />
  );
}

export function AdminRequestsRoute() {
  const [statusFilter, setStatus] = useState<AdminRequestStatusFilter>('ALL');
  const [categoryFilter, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const requests = useAdminRequests({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    categoryId: categoryFilter || undefined,
    page,
    limit: pageSize,
  });
  const { categories, services } = useAdminCatalog();

  return (
    <AdminRequestsPage
      requests={requests.data ?? []}
      categories={categories.data ?? []}
      services={services.data ?? []}
      isLoading={
        requests.status === 'loading' ||
        categories.status === 'loading' ||
        services.status === 'loading'
      }
      error={requests.error ?? categories.error ?? services.error}
      statusFilter={statusFilter}
      categoryFilter={categoryFilter}
      onStatusFilterChange={(status) => {
        setStatus(status);
        setPage(1);
      }}
      onCategoryFilterChange={(categoryId) => {
        setCategory(categoryId === 'ALL' ? '' : categoryId);
        setPage(1);
      }}
      page={page}
      hasNextPage={requests.data?.length === pageSize}
      onPageChange={setPage}
      onRetry={() => {
        if (requests.status === 'error') requests.retry();
        if (categories.status === 'error') categories.retry();
        if (services.status === 'error') services.retry();
      }}
    />
  );
}
