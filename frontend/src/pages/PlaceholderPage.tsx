import { Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseLabel: string;
  routePath: string;
  stitchRef?: string;
}

export function PlaceholderPage({
  title,
  description,
  phaseLabel,
  routePath,
  stitchRef,
}: PlaceholderPageProps) {
  return (
    <section aria-labelledby="page-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="secondary" className="mb-2">
            {phaseLabel}
          </Badge>
          <h1 id="page-heading" className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">{description}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Estructura lista para integración</span>
          </CardTitle>
          <CardDescription>
            Ruta registrada: <code className="font-mono text-xs">{routePath}</code>
            {stitchRef ? ` · Referencia Stitch: ${stitchRef}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-on-surface-variant">
            Base de layout, tokens de diseño y contratos activos. La vista funcional completa se
            habilita en su fase correspondiente del Sprint 3.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
