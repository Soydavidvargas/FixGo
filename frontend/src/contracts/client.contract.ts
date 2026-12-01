import { z } from 'zod';
import type {
  ApiError,
  AuthUser,
  CategoryDto,
  RecommendationResultDto,
  RequestStatus,
  ReviewDto,
  ServiceDto,
  ServiceRequestDto,
  TechnicianDto,
} from './types';

export const profileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'El nombre no puede superar 100 caracteres'),
});

export type ProfileUpdateFormValues = z.infer<typeof profileUpdateSchema>;

export const createRequestSchema = z.object({
  categoryId: z.string().trim().min(1, 'Selecciona una categoría de servicio'),
  serviceId: z.string().trim().min(1, 'Selecciona un servicio específico'),
  technicianId: z.string().trim().min(1, 'Selecciona un técnico disponible'),
  description: z
    .string()
    .trim()
    .min(10, 'Describe el problema con al menos 10 caracteres')
    .max(1000, 'La descripción no puede superar 1000 caracteres'),
  departmentCode: z.string().regex(/^[0-9]{2}$/, 'Selecciona un departamento DIVIPOLA válido'),
  municipalityCode: z.string().regex(/^[0-9]{5}$/, 'Selecciona un municipio DIVIPOLA válido'),
  address: z
    .string()
    .trim()
    .min(5, 'Ingresa una dirección de al menos 5 caracteres')
    .max(200, 'La dirección no puede superar 200 caracteres'),
});

export type CreateRequestFormValues = z.infer<typeof createRequestSchema>;

export const reviewFormSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, 'Selecciona una calificación entre 1 y 5 estrellas')
    .max(5, 'La calificación máxima es 5 estrellas'),
  comment: z.string().trim().max(500, 'El comentario no puede superar 500 caracteres').optional(),
});

export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export interface ClientDashboardPageProps {
  user?: AuthUser | null;
  categories?: CategoryDto[];
  services?: ServiceDto[];
  requests?: ServiceRequestDto[];
  isLoading?: boolean;
  error?: ApiError | string | null;
  onRetry?: () => void;
}

export interface ClientProfilePageProps {
  user?: AuthUser | null;
  isLoading?: boolean;
  isSubmitting?: boolean;
  error?: ApiError | string | null;
  successMessage?: string | null;
  onSubmit?: (values: ProfileUpdateFormValues) => Promise<void | boolean>;
  onRetry?: () => void;
}

export type ClientRequestFilter = 'ALL' | 'OPEN' | RequestStatus;

export interface ClientRequestsPageProps {
  requests?: ServiceRequestDto[];
  services?: ServiceDto[];
  technicians?: TechnicianDto[];
  isLoading?: boolean;
  error?: ApiError | string | null;
  statusFilter?: ClientRequestFilter;
  onStatusFilterChange?: (status: ClientRequestFilter) => void;
  page?: number;
  hasNextPage?: boolean;
  onPageChange?: (page: number) => void;
  onRetry?: () => void;
}

export interface NewRequestPageProps {
  categories?: CategoryDto[];
  services?: ServiceDto[];
  technicians?: TechnicianDto[];
  recommendation?: RecommendationResultDto | null;
  isAiDisabled?: boolean;
  isLoadingCatalog?: boolean;
  isSubmitting?: boolean;
  error?: ApiError | string | null;
  createdRequest?: ServiceRequestDto | null;
  submissionUncertain?: boolean;
  onFiltersChange?: (filters: {
    categoryId: string;
    departmentCode: string;
    municipalityCode: string;
  }) => void;
  onSubmit?: (values: CreateRequestFormValues) => Promise<void>;
  onRetry?: () => void;
}

export interface ClientRequestDetailPageProps {
  request?: ServiceRequestDto | null;
  service?: ServiceDto | null;
  technician?: TechnicianDto | null;
  review?: ReviewDto | null;
  canCancel?: boolean;
  canReview?: boolean;
  isLoading?: boolean;
  isCancelling?: boolean;
  isSubmittingReview?: boolean;
  error?: ApiError | string | null;
  actionError?: ApiError | string | null;
  onCancel?: (requestId: string) => Promise<void>;
  onSubmitReview?: (requestId: string, values: ReviewFormValues) => Promise<void | boolean>;
  onRetry?: () => void;
}
