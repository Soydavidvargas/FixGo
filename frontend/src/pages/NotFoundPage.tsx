import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/domain/EmptyState';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl py-12">
      <EmptyState
        title="Página no encontrada"
        headingAs="h1"
        description="La ruta que intentas consultar no existe o cambió de ubicación."
        action={
          <Button asChild>
            <Link to="/">Volver al inicio</Link>
          </Button>
        }
      />
    </div>
  );
}
