import { z } from 'zod';
import type {
  AdminMetricsDto,
  ApiError,
  AuthUser,
  CategoryDto,
  RequestStatus,
  ServiceDto,
  ServiceRequestDto,
  UserRole,
} from './types';

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(80, 'El nombre no puede superar 80 caracteres'),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'El slug solo permite minúsculas, números y guiones'),
  description: z.string().trim().max(500, 'La descripción no puede superar 500 caracteres'),
  active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categoryInputSchema>;

export const serviceInputSchema = z.object({
  categoryId: z.string().trim().min(1, 'Selecciona una categoría'),
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'El nombre no puede superar 100 caracteres'),
  description: z.string().trim().max(500, 'La descripción no puede superar 500 caracteres'),
  active: z.boolean(),
});

export type ServiceFormValues = z.infer<typeof serviceInputSchema>;

export interface AdminDashboardPageProps {
  metrics?: AdminMetricsDto | null;
  isLoading?: boolean;
  error?: ApiError | string | null;
  onRetry?: () => void;
}

export type AdminUserRoleFilter = 'ALL' | UserRole;
export type AdminUserActiveFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface AdminUsersPageProps {
  users?: AuthUser[];
  isLoading?: boolean;
  isUpdatingUser?: boolean;
  error?: ApiError | string | null;
  actionError?: ApiError | string | null;
  roleFilter?: AdminUserRoleFilter;
  activeFilter?: AdminUserActiveFilter;
  onRoleFilterChange?: (role: AdminUserRoleFilter) => void;
  onActiveFilterChange?: (active: AdminUserActiveFilter) => void;
  onToggleUserActive?: (userId: string, nextActive: boolean) => Promise<void>;
  page?: number;
  hasNextPage?: boolean;
  onPageChange?: (page: number) => void;
  onRetry?: () => void;
}

export interface AdminCatalogPageProps {
  categories?: CategoryDto[];
  services?: ServiceDto[];
  isLoading?: boolean;
  isSaving?: boolean;
  error?: ApiError | string | null;
  actionError?: ApiError | string | null;
  onCreateCategory?: (values: CategoryFormValues) => Promise<void | boolean>;
  onUpdateCategory?: (id: string, values: CategoryFormValues) => Promise<void | boolean>;
  onToggleCategoryActive?: (category: CategoryDto, nextActive: boolean) => Promise<void>;
  onCreateService?: (values: ServiceFormValues) => Promise<void | boolean>;
  onUpdateService?: (id: string, values: ServiceFormValues) => Promise<void | boolean>;
  onToggleServiceActive?: (service: ServiceDto, nextActive: boolean) => Promise<void>;
  onRetry?: () => void;
}

export type AdminRequestStatusFilter = 'ALL' | RequestStatus;

export interface AdminRequestsPageProps {
  requests?: ServiceRequestDto[];
  categories?: CategoryDto[];
  services?: ServiceDto[];
  isLoading?: boolean;
  error?: ApiError | string | null;
  statusFilter?: AdminRequestStatusFilter;
  categoryFilter?: string;
  onStatusFilterChange?: (status: AdminRequestStatusFilter) => void;
  onCategoryFilterChange?: (categoryId: string) => void;
  page?: number;
  hasNextPage?: boolean;
  onPageChange?: (page: number) => void;
  onRetry?: () => void;
}
