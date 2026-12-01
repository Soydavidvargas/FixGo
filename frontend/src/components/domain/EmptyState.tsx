import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <Card className={cn('border-dashed bg-surface-container-low/50', className)}>
      <CardContent className="flex flex-col items-center justify-center px-6 py-10 text-center">
        <div
          aria-hidden="true"
          className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-container text-primary"
        >
          {icon ?? <Inbox className="h-6 w-6" />}
        </div>
        <h3 className="text-base font-semibold text-on-surface">{title}</h3>
        <p className="mt-1.5 max-w-md text-sm text-on-surface-variant">{description}</p>
        {action ? <div className="mt-5">{action}</div> : null}
      </CardContent>
    </Card>
  );
}
