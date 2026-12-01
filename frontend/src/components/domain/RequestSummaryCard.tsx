import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { RequestStatusBadge } from '@/components/domain/RequestStatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { ServiceRequestDto } from '@/contracts/types';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';

export interface RequestSummaryCardProps {
  request: ServiceRequestDto;
  detailTo: string;
  serviceName?: string;
  counterpartLabel?: string;
  actionLabel?: string;
}

export function RequestSummaryCard({
  request,
  detailTo,
  serviceName,
  counterpartLabel,
  actionLabel = 'Ver detalle',
}: RequestSummaryCardProps) {
  const deptName = getDepartmentName(request.location.departmentCode);
  const muniName = getMunicipalityName(request.location.municipalityCode);
  const locationLabel =
    muniName && deptName && muniName !== deptName ? `${muniName}, ${deptName}` : muniName || deptName;

  const createdDate = request.createdAt
    ? new Date(request.createdAt).toLocaleDateString('es-CO', {
        dateStyle: 'medium',
      })
    : null;

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-[var(--shadow-card-hover)]">
      <CardHeader className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <RequestStatusBadge status={request.status} />
          {createdDate ? (
            <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{createdDate}</span>
            </span>
          ) : null}
        </div>
        <CardTitle className="text-base">{serviceName ?? `Servicio ${request.serviceId}`}</CardTitle>
        {counterpartLabel ? (
          <p className="text-xs font-medium text-on-surface-variant">{counterpartLabel}</p>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="line-clamp-3 text-sm text-on-surface-variant">{request.description}</p>
        <p className="flex items-center gap-1.5 text-xs text-on-surface-variant">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate">{locationLabel}</span>
        </p>
      </CardContent>

      <CardFooter>
        <Button asChild variant="secondary" className="w-full justify-between">
          <Link to={detailTo}>
            <span>{actionLabel}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
