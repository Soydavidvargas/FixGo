import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface RatingStarsProps {
  rating: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function RatingStars({ rating, size = 'sm', className }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(5, Math.round(rating)));
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <span
      role="img"
      aria-label={`Calificación ${clamped} de 5 estrellas`}
      className={cn('inline-flex items-center gap-0.5', className)}
    >
      {Array.from({ length: 5 }).map((_, index) => {
        const filled = index < clamped;
        return (
          <Star
            key={index}
            aria-hidden="true"
            className={cn(
              iconSize,
              filled ? 'fill-amber-400 text-amber-500' : 'fill-transparent text-outline-variant',
            )}
          />
        );
      })}
    </span>
  );
}
