import { Link } from 'react-router-dom';
import { Check, House } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BrandLogoProps {
  to?: string;
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  premium?: boolean;
  className?: string;
}

const sizeMap = {
  sm: { box: 'h-8 w-8 rounded-lg', icon: 'h-4 w-4', text: 'text-xl' },
  md: { box: 'h-9 w-9 rounded-xl', icon: 'h-5 w-5', text: 'text-2xl' },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 'h-6 w-6', text: 'text-3xl' },
};

export function BrandLogo({
  to = '/',
  size = 'md',
  subtitle,
  className,
  premium = false,
}: BrandLogoProps) {
  const tokens = sizeMap[size];
  const content = (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex shrink-0 items-center justify-center bg-primary text-on-primary shadow-xs',
          tokens.box,
          premium && 'market-brand-icon',
        )}
      >
        {premium ? (
          <House className={tokens.icon} strokeWidth={2.6} />
        ) : (
          <Check className={cn('stroke-[3]', tokens.icon)} />
        )}
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn('font-bold tracking-tight text-on-surface', tokens.text)}>
          fixgo<span className={premium ? 'market-brand-dot' : 'text-primary'}>.</span>
        </span>
        {subtitle ? (
          <span className="mt-0.5 text-[11px] font-medium text-on-surface-variant">{subtitle}</span>
        ) : null}
      </span>
    </span>
  );

  if (!to) {
    return content;
  }

  return (
    <Link
      to={to}
      aria-label="FixGo inicio"
      className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      {content}
    </Link>
  );
}
