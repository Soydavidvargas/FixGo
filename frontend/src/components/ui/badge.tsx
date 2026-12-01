import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-on-primary',
        secondary: 'border-primary-fixed-dim bg-secondary-container/40 text-on-primary-fixed-variant',
        info: 'border-tertiary-fixed bg-tertiary-fixed/70 text-tertiary',
        warning: 'border-amber-300 bg-amber-50 text-amber-900',
        success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
        destructive: 'border-error/30 bg-error-container text-on-error-container',
        outline: 'border-outline-variant bg-surface-container-lowest text-on-surface-variant',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
