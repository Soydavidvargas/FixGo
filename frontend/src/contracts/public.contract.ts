import { z } from 'zod';
import type { ApiError, CategoryDto, ReviewDto, ServiceDto, TechnicianDto } from './types';

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export const loginFormSchema = z.object({
  email: z.string().trim().email('Ingresa un correo electrónico válido'),
  password: z
    .string()
    .min(1, 'Ingresa tu contraseña')
    .refine((val) => utf8ByteLength(val) <= 72, 'La contraseña excede el límite permitido'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z
  .object({
    role: z.enum(['CLIENT', 'TECHNICIAN']),
    name: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(100, 'El nombre no puede superar 100 caracteres'),
    email: z.string().trim().email('Ingresa un correo electrónico válido'),
    password: z
      .string()
      .min(12, 'La contraseña debe tener al menos 12 caracteres')
      .refine((val) => utf8ByteLength(val) <= 72, 'La contraseña no puede superar 72 bytes UTF-8'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
    consent: z.literal(true, {
      error: 'Debes aceptar la política de tratamiento de datos (Ley 1581 de 2012)',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden',
  });

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type RegisterInput = Omit<RegisterFormValues, 'confirmPassword'>;

export interface LandingPageProps {
  categories?: CategoryDto[];
  isLoadingCategories?: boolean;
  categoryError?: string | null;
  onRetryCategories?: () => void;
  onStartSearch?: (description: string) => void;
  manualSearch?: boolean;
  services?: ServiceDto[];
  technicians?: TechnicianDto[];
  isLoadingShowcase?: boolean;
  showcaseError?: string | null;
  onRetryShowcase?: () => void;
}

export interface ServicesFilters {
  categoryId: string;
  departmentCode: string;
  municipalityCode: string;
}

export interface ServicesCatalogPageProps {
  categories?: CategoryDto[];
  services?: ServiceDto[];
  technicians?: TechnicianDto[];
  isLoading?: boolean;
  error?: ApiError | string | null;
  filters?: ServicesFilters;
  onFiltersChange?: (next: ServicesFilters, query?: string) => void;
  onRetry?: () => void;
  pagination?: { page: number; canGoNext: boolean; goTo: (page: number) => void };
}

export interface TechnicianPublicProfilePageProps {
  technician?: TechnicianDto | null;
  categories?: CategoryDto[];
  reviews?: ReviewDto[];
  isLoading?: boolean;
  error?: ApiError | string | null;
  onRetry?: () => void;
  isLoadingReviews?: boolean;
  reviewsError?: string | null;
  onRetryReviews?: () => void;
}

export interface LoginPageProps {
  onSubmit?: (values: LoginFormValues) => Promise<void>;
  isSubmitting?: boolean;
  error?: ApiError | string | null;
}

export interface RegisterPageProps {
  onSubmit?: (values: RegisterInput) => Promise<void>;
  isSubmitting?: boolean;
  error?: ApiError | string | null;
}
