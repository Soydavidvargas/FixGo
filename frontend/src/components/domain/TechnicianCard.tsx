import { Link } from 'react-router-dom';
import { Briefcase, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import type { CategoryDto, TechnicianDto } from '@/contracts/types';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';

export interface TechnicianCardProps {
  technician: TechnicianDto;
  categories?: CategoryDto[];
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function TechnicianCard({ technician, categories = [] }: TechnicianCardProps) {
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat.name]));
  const specialtyNames = (technician.specialtyIds ?? [])
    .map((id) => categoryMap.get(id))
    .filter((name): name is string => Boolean(name));

  const hasLocation = Boolean(technician.departmentCode || technician.municipalityCode);
  const deptName = technician.departmentCode ? getDepartmentName(technician.departmentCode) : '';
  const muniName = technician.municipalityCode
    ? getMunicipalityName(technician.municipalityCode)
    : '';
  const locationLabel = !hasLocation
    ? 'Ubicación no registrada'
    : muniName && deptName && muniName !== deptName
      ? `${muniName}, ${deptName}`
      : muniName || deptName;

  const availabilityLabel =
    technician.available === undefined
      ? 'Perfil por completar'
      : technician.available
        ? 'Disponible'
        : 'No disponible';

  return (
    <Card className="flex h-full min-w-0 flex-col justify-between transition-shadow hover:shadow-[var(--shadow-card-hover)]">
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary"
            >
              {getInitials(technician.name)}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-on-surface">
                {technician.name}
              </h3>
              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-on-surface-variant">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          <Badge
            variant={technician.available === true ? 'success' : 'outline'}
            className="shrink-0"
          >
            {availabilityLabel}
          </Badge>
        </div>

        {specialtyNames.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {specialtyNames.map((spec) => (
              <Badge key={spec} variant="secondary">
                {spec}
              </Badge>
            ))}
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="line-clamp-3 text-sm text-on-surface-variant">
          {technician.bio && technician.bio.trim().length > 0
            ? technician.bio
            : 'Presentación sin publicar.'}
        </p>
        {typeof technician.experienceYears === 'number' ? (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
            <Briefcase className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>{technician.experienceYears} años de experiencia declarada</span>
          </p>
        ) : null}
      </CardContent>

      <CardFooter>
        <Button asChild className="w-full">
          <Link to={`/technicians/${technician.id}`}>Ver perfil</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
