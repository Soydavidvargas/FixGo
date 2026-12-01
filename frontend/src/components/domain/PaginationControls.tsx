import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface PaginationControlsProps {
  page: number;
  hasNextPage: boolean;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}

export function PaginationControls({
  page,
  hasNextPage,
  onPageChange,
  disabled = false,
}: PaginationControlsProps) {
  if (page <= 1 && !hasNextPage) {
    return null;
  }

  return (
    <nav
      aria-label="Paginación de resultados"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/60 pt-4"
    >
      <span className="text-xs font-medium text-on-surface-variant tabular-nums">
        Página {page}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Anterior</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled || !hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Siguiente</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
