import { z } from 'zod';
import type {
  ApiError,
  CategoryDto,
  RequestStatus,
  ReviewDto,
  ServiceDto,
  ServiceRequestDto,
  TechnicianProfileDto,
} from './types';

export const technicianProfileSchema = z.object({
  specialtyIds: z
    .array(z.string().trim().min(1))
    .min(1, 'Selecciona al menos una especialidad')
    .refine((ids) => new Set(ids).size === ids.length, 'No repitas especialidades'),
  departmentCode: z.string().regex(/^[0-9]{2}$/, 'Selecciona un departamento DIVIPOLA válido'),
  municipalityCode: z.string().regex(/^[0-9]{5}$/, 'Selecciona un municipio DIVIPOLA válido'),
  available: z.boolean(),
  bio: z.string().trim().max(1000, 'La presentación profesional no puede superar 1000 caracteres'),
  experienceYears: z
    .number({ error: 'Ingresa los años de experiencia' })
    .int('Ingresa un número entero de años')
    .min(0, 'La experiencia mínima es 0 años')
    .max(70, 'La experiencia máxima permitida es 70 años'),
});

export type TechnicianProfileFormValues = z.infer<typeof technicianProfileSchema>;

export type TechnicianRequestFilter = 'ALL' | 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'HISTORY';

export type TechnicianTransitionStatus = Extract<
  RequestStatus,
  'ACCEPTED' | 'REJECTED' | 'IN_PROGRESS' | 'COMPLETED'
>;

export interface TechnicianDashboardPageProps {
  profile?: TechnicianProfileDto | null;
  requests?: ServiceRequestDto[];
  services?: ServiceDto[];
  reviews?: ReviewDto[];
  isLoading?: boolean;
  isTogglingAvailability?: boolean;
  error?: ApiError | string | null;
  onToggleAvailability?: (available: boolean) => Promise<void>;
  onRetry?: () => void;
}

export interface TechnicianProfilePageProps {
  profile?: TechnicianProfileDto | null;
  categories?: CategoryDto[];
  isLoading?: boolean;
  isSubmitting?: boolean;
  error?: ApiError | string | null;
  successMessage?: string | null;
  onSubmit?: (values: TechnicianProfileFormValues) => Promise<void | boolean>;
  onRetry?: () => void;
}

export interface TechnicianRequestsPageProps {
  requests?: ServiceRequestDto[];
  services?: ServiceDto[];
  isLoading?: boolean;
  error?: ApiError | string | null;
  statusFilter?: TechnicianRequestFilter;
  onStatusFilterChange?: (filter: TechnicianRequestFilter) => void;
  page?: number;
  hasNextPage?: boolean;
  onPageChange?: (page: number) => void;
  onRetry?: () => void;
}

export interface TechnicianRequestDetailPageProps {
  request?: ServiceRequestDto | null;
  service?: ServiceDto | null;
  review?: ReviewDto | null;
  allowedActions?: readonly TechnicianTransitionStatus[];
  isLoading?: boolean;
  isUpdatingStatus?: boolean;
  error?: ApiError | string | null;
  actionError?: ApiError | string | null;
  onTransitionStatus?: (
    requestId: string,
    nextStatus: TechnicianTransitionStatus,
  ) => Promise<void | boolean>;
  onRetry?: () => void;
}
