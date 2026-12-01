import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { loginFormSchema, type LoginPageProps } from '@/contracts/public.contract';

export function LoginPage({ onSubmit, isSubmitting = false, error = null }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      const nextErrors: { email?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === 'email' && !nextErrors.email) nextErrors.email = issue.message;
        if (key === 'password' && !nextErrors.password) nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    if (onSubmit) {
      await onSubmit(parsed.data);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-8 py-4 lg:grid-cols-12 lg:py-8">
      {/* Desktop Info Column (Stitch 09) */}
      <div className="hidden space-y-6 lg:col-span-6 lg:block">
        <Badge variant="secondary">Acceso seguro con sesión de servidor</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-on-surface">
          Tu hogar, en <span className="text-primary">buenas manos</span>.
        </h1>
        <p className="text-base leading-relaxed text-on-surface-variant">
          Ingresa con tu correo electrónico registrado para gestionar solicitudes, revisar estados y
          coordinar servicios domiciliarios en Colombia.
        </p>
        <div className="grid gap-3">
          <Card className="bg-surface-container-low/50">
            <CardHeader className="p-4">
              <CardTitle className="flex items-center gap-2 text-sm">
                <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Protección de datos (Ley 1581 de 2012)</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Tu sesión se gestiona mediante cookie HttpOnly revocable y tu dirección privada solo
                se comparte tras aceptar el servicio.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>

      {/* Form Card (Stitch 09 / 10) */}
      <Card className="lg:col-span-6">
        <CardHeader>
          <h1 className="text-2xl font-bold leading-7 tracking-tight text-on-surface">
            Iniciar sesión
          </h1>
          <CardDescription>
            Ingresa tus credenciales personales para acceder a tu panel.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
            <ErrorBanner title="Acceso no completado" error={error} />

            <div className="space-y-1.5">
              <Label htmlFor="login-email">
                Correo electrónico <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@correo.com"
                required
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              />
              {fieldErrors.email ? (
                <p id="login-email-error" role="alert" className="text-xs font-medium text-error">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">
                Contraseña <span aria-hidden="true">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                  className="pr-12"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p id="login-password-error" role="alert" className="text-xs font-medium text-error">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Verificando credenciales...' : 'Iniciar sesión'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-xs text-on-surface-variant">
              <Lock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>Acceso directo por correo, sin intermediarios sociales</span>
            </p>

            <p className="border-t border-outline-variant/60 pt-4 text-center text-sm text-on-surface-variant">
              ¿No tienes una cuenta aún?{' '}
              <Link to="/register" className="font-semibold text-primary hover:underline">
                Regístrate aquí
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
