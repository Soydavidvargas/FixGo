import { CheckCircle2, Clock, PlayCircle, Slash, XCircle } from 'lucide-react';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import type { RequestStatus } from '@/contracts/types';

const STATUS_META: Record<
  RequestStatus,
  {
    label: string;
    variant: NonNullable<BadgeProps['variant']>;
    Icon: typeof Clock;
  }
> = {
  PENDING: { label: 'Pendiente', variant: 'warning', Icon: Clock },
  ACCEPTED: { label: 'Aceptada', variant: 'info', Icon: CheckCircle2 },
  IN_PROGRESS: { label: 'En progreso', variant: 'secondary', Icon: PlayCircle },
  COMPLETED: { label: 'Finalizada', variant: 'success', Icon: CheckCircle2 },
  REJECTED: { label: 'Rechazada', variant: 'destructive', Icon: XCircle },
  CANCELLED: { label: 'Cancelada', variant: 'outline', Icon: Slash },
};

export interface RequestStatusBadgeProps {
  status: RequestStatus;
  className?: string;
}

export function RequestStatusBadge({ status, className }: RequestStatusBadgeProps) {
  const { label, variant, Icon } = STATUS_META[status];
  return (
    <Badge variant={variant} className={className}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
