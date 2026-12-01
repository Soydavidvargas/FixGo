import type { ApiError, CategoryDto } from './types';

export type AsyncViewStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

export interface AsyncViewState<T> {
  status: AsyncViewStatus;
  data: T | null;
  error: ApiError | string | null;
}

export interface ManualCategorySelectionProps {
  categories: CategoryDto[];
  selectedCategoryId: string | null;
  onSelectCategory: (categoryId: string) => void;
  recommendationNote?: string;
  isAiDisabled?: boolean;
  disabled?: boolean;
}

export interface PaginationState {
  page: number;
  limit: number;
  hasNextPage: boolean;
}
