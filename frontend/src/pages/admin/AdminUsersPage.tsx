import { useState } from 'react';
import { ShieldAlert, Users } from 'lucide-react';
import { ConfirmDialog } from '@/components/domain/ConfirmDialog';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { PaginationControls } from '@/components/domain/PaginationControls';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import type {
  AdminUserActiveFilter,
  AdminUserRoleFilter,
  AdminUsersPageProps,
} from '@/contracts/admin.contract';
import type { AuthUser, UserRole } from '@/contracts/types';

const ROLE_LABELS: Record<UserRole, string> = {
  CLIENT: 'Cliente',
  TECHNICIAN: 'Técnico',
  ADMIN: 'Administrador',
};

export function AdminUsersPage({
  users = [],
  isLoading = false,
  isUpdatingUser = false,
  error = null,
  actionError = null,
  roleFilter,
  activeFilter,
  onRoleFilterChange,
  onActiveFilterChange,
  onToggleUserActive,
  page = 1,
  hasNextPage = false,
  onPageChange,
  onRetry,
}: AdminUsersPageProps) {
  const [localRoleFilter, setLocalRoleFilter] = useState<AdminUserRoleFilter>('ALL');
  const [localActiveFilter, setLocalActiveFilter] = useState<AdminUserActiveFilter>('ALL');
  const [pendingToggle, setPendingToggle] = useState<{
    user: AuthUser;
    nextActive: boolean;
  } | null>(null);

  const currentRole = roleFilter ?? localRoleFilter;
  const currentActive = activeFilter ?? localActiveFilter;

  const filteredUsers = users.filter((u) => {
    if (currentRole !== 'ALL' && u.role !== currentRole) return false;
    if (currentActive === 'ACTIVE' && !u.active) return false;
    if (currentActive === 'INACTIVE' && u.active) return false;
    return true;
  });

  const handleConfirmToggle = async () => {
    if (!pendingToggle) return;
    const { user, nextActive } = pendingToggle;
    setPendingToggle(null);
    if (onToggleUserActive) {
      await onToggleUserActive(user.id, nextActive);
    }
  };

  return (
    <div className="premium-page admin-users space-y-6">
      <div className="premium-page-heading">
        <h1 className="premium-page-title">Gestión de usuarios</h1>
        <p className="text-sm text-on-surface-variant">
          Habilita o desactiva cuentas de clientes, técnicos y administradores preservando la
          integridad histórica.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="admin-user-role-filter">Rol de usuario</Label>
            <Select
              id="admin-user-role-filter"
              value={currentRole}
              onChange={(e) => {
                const next = e.target.value as AdminUserRoleFilter;
                if (roleFilter === undefined) setLocalRoleFilter(next);
                onRoleFilterChange?.(next);
              }}
            >
              <option value="ALL">Todos los roles</option>
              <option value="CLIENT">Clientes</option>
              <option value="TECHNICIAN">Técnicos</option>
              <option value="ADMIN">Administradores</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-user-active-filter">Estado de cuenta</Label>
            <Select
              id="admin-user-active-filter"
              value={currentActive}
              onChange={(e) => {
                const next = e.target.value as AdminUserActiveFilter;
                if (activeFilter === undefined) setLocalActiveFilter(next);
                onActiveFilterChange?.(next);
              }}
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Activos</option>
              <option value="INACTIVE">Inactivos</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <ErrorBanner error={error} onRetry={onRetry} />
      <ErrorBanner error={actionError} title="No se pudo actualizar el estado del usuario" />

      {isLoading ? (
        <LoadingState label="Cargando usuarios registrados..." rows={3} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No hay usuarios para este filtro"
          description="Ajusta los filtros de rol o estado para consultar otras cuentas."
        />
      ) : (
        <div className="space-y-4">
          {/* Mobile Cards (360px+ safe) */}
          <div className="grid gap-3 md:hidden">
            {filteredUsers.map((u) => (
              <Card key={u.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-on-surface">{u.name}</p>
                      <p className="truncate text-xs text-on-surface-variant">
                        {u.email ?? 'Correo no mostrado'}
                      </p>
                    </div>
                    <Badge variant={u.active ? 'success' : 'outline'}>
                      {u.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="secondary">{ROLE_LABELS[u.role]}</Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant={u.active ? 'destructive' : 'secondary'}
                      disabled={isUpdatingUser}
                      onClick={() => setPendingToggle({ user: u, nextActive: !u.active })}
                    >
                      {u.active ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table (Stitch 03) */}
          <div className="hidden overflow-x-auto rounded-2xl border border-outline-variant/60 bg-surface-container-lowest md:block">
            <table className="premium-table w-full text-left text-sm">
              <caption className="sr-only">Usuarios de FixGo</caption>
              <thead className="border-b border-outline-variant/60 bg-surface-container-low text-xs uppercase text-on-surface-variant">
                <tr>
                  <th className="px-4 py-3 font-semibold">Usuario</th>
                  <th className="px-4 py-3 font-semibold">Correo</th>
                  <th className="px-4 py-3 font-semibold">Rol</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 text-right font-semibold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/50">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-container-low/40">
                    <td className="px-4 py-3.5 font-medium text-on-surface">{u.name}</td>
                    <td className="px-4 py-3.5 text-on-surface-variant">
                      {u.email ?? 'No disponible'}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="secondary">{ROLE_LABELS[u.role]}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={u.active ? 'success' : 'outline'}>
                        {u.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant={u.active ? 'destructive' : 'secondary'}
                        disabled={isUpdatingUser}
                        onClick={() => setPendingToggle({ user: u, nextActive: !u.active })}
                      >
                        {u.active ? 'Desactivar' : 'Activar'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-surface-container-low p-3 text-xs text-on-surface-variant">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              FixGo no realiza eliminación física de usuarios y protege atómicamente al último
              administrador activo contra desactivación concurrente.
            </span>
          </div>

          {onPageChange ? (
            <PaginationControls page={page} hasNextPage={hasNextPage} onPageChange={onPageChange} />
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={pendingToggle !== null}
        onOpenChange={(open) => {
          if (!open) setPendingToggle(null);
        }}
        title={
          pendingToggle?.nextActive
            ? `¿Activar a ${pendingToggle.user.name}?`
            : `¿Desactivar a ${pendingToggle?.user.name ?? 'este usuario'}?`
        }
        description={
          pendingToggle?.nextActive
            ? 'La cuenta volverá a tener acceso según su rol asignado.'
            : pendingToggle?.user.role === 'ADMIN'
              ? 'La sesión administrativa será revocada. El servidor bloqueará esta operación si no queda otro administrador activo.'
              : 'La sesión del usuario será revocada y no podrá iniciar sesión hasta ser reactivado.'
        }
        confirmLabel={pendingToggle?.nextActive ? 'Sí, activar cuenta' : 'Sí, desactivar cuenta'}
        cancelLabel="Cancelar"
        destructive={pendingToggle?.nextActive === false}
        isLoading={isUpdatingUser}
        onConfirm={handleConfirmToggle}
      />
    </div>
  );
}
