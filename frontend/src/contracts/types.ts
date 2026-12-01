/**
 * OpenAPI 3.0.3 aligned DTO contracts for FixGo frontend & Codex API integration.
 */

export type UserRole = 'CLIENT' | 'TECHNICIAN' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export interface ApiError {
  code: string;
  message: string;
  requestId?: string;
}

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  active: boolean;
}

export interface ServiceDto {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  active: boolean;
}

export interface TechnicianPublicDto {
  userId: string;
  name: string;
  specialtyIds: string[];
  departmentCode: string;
  municipalityCode: string;
  available: boolean;
  bio: string;
  experienceYears: number;
  ratingAverage: number;
  reviewCount: number;
}

export interface TechnicianProfileDto {
  userId: string;
  specialtyIds: string[];
  departmentCode: string;
  municipalityCode: string;
  available: boolean;
  bio: string;
  experienceYears: number;
}

export type RequestStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface RequestStatusHistoryItem {
  status: RequestStatus;
  changedBy: string;
  changedAt: string;
}

export interface RequestLocationDto {
  departmentCode: string;
  municipalityCode: string;
  address?: string;
}

export interface ServiceRequestDto {
  id: string;
  clientId: string;
  technicianId: string;
  serviceId: string;
  description: string;
  location: RequestLocationDto;
  status: RequestStatus;
  statusHistory: RequestStatusHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDto {
  id: string;
  requestId?: string;
  clientId?: string;
  technicianId: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface RecommendationResultDto {
  categoryId: string | null;
  explanation: string;
  needsClarification: boolean;
}

export interface AdminMetricsDto {
  activeUsers: number;
  technicians: number;
  pendingRequests: number;
  completedRequests: number;
}
