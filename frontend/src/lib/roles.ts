import type { UserRole } from '@/contracts/types';

export const DEFAULT_ROLE_HOME: Record<UserRole, string> = {
  CLIENT: '/client',
  TECHNICIAN: '/technician',
  ADMIN: '/admin',
};

export function getDefaultRouteForRole(role: UserRole): string {
  return DEFAULT_ROLE_HOME[role];
}
