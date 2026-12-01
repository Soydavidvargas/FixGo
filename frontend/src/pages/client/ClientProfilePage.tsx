import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Shield, UserCheck } from 'lucide-react';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contracts/auth.contract';
import { profileUpdateSchema, type ClientProfilePageProps } from '@/contracts/client.contract';

export function ClientProfilePage({
  user: userProp,
  isLoading = false,
  isSubmitting = false,
  error = null,
  successMessage = null,
  onSubmit,
  onRetry,
}: ClientProfilePageProps) {
  const { user: authUser } = useAuth();
  const activeUser = userProp ?? authUser;

  const [draftName, setDraftName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  const name = draftName ?? activeUser?.name ?? '';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalSuccess(null);

    const parsed = profileUpdateSchema.safeParse({ name });
    if (!parsed.success) {
      setNameError(parsed.error.issues[0]?.message ?? 'Nombre inválido');
      return;
    }

    setNameError(null);
    if (onSubmit) {
      if ((await onSubmit(parsed.data)) === false) return;
      setDraftName(parsed.data.name);
      setLocalSuccess('Perfil actualizado correctamente.');
    }
  };

  if (isLoading) {
    return <LoadingState label="Cargando información de tu perfil..." rows={2} />;
  }

  const resolvedSuccess = successMessage ?? localSuccess;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">Mi perfil</h1>
        <p className="text-sm text-on-surface-variant">
          Consulta el estado de tu cuenta y actualiza el nombre visible en tus solicitudes.
        </p>
      </div>

      <ErrorBanner error={error} onRetry={onRetry} />

      {resolvedSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{resolvedSuccess}</span>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Información de la cuenta</CardTitle>
              <CardDescription>
                Los permisos y el rol de usuario son administrados por el servidor.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">Cliente</Badge>
              <Badge variant={activeUser?.active === false ? 'destructive' : 'success'}>
                {activeUser?.active === false ? 'Cuenta inactiva' : 'Cuenta activa'}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-container-low p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
              <Mail className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Correo registrado</span>
            </p>
            <p className="mt-1 truncate text-sm font-medium text-on-surface">
              {activeUser?.email ?? 'Correo asociado a la sesión actual'}
            </p>
          </div>
          <div className="rounded-xl bg-surface-container-low p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
              <Shield className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Protección de datos</span>
            </p>
            <p className="mt-1 text-sm font-medium text-on-surface">
              Sesión protegida y consentimiento Ley 1581
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserCheck className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Editar datos personales</span>
          </CardTitle>
          <CardDescription>
            Este nombre se mostrará al técnico cuando asignes o gestiones una solicitud.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="client-profile-name">Nombre completo</Label>
              <Input
                id="client-profile-name"
                value={name}
                onChange={(e) => {
                  setDraftName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? 'client-profile-name-error' : undefined}
                placeholder="Ej. Camila Andrea Torres"
                maxLength={100}
              />
              {nameError ? (
                <p id="client-profile-name-error" className="text-xs font-medium text-error">
                  {nameError}
                </p>
              ) : (
                <p className="text-xs text-on-surface-variant">Entre 2 y 100 caracteres.</p>
              )}
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
