import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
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
    <div className="premium-auth premium-auth-login">
      <div className="premium-auth-story" aria-hidden="true">
        <img src="/premium/hero-640.webp" width="640" height="427" alt="" decoding="async" />
        <div className="premium-auth-story-copy">
          <p>FixGo · Servicios a domicilio</p>
          <strong>Tu hogar, en buenas manos.</strong>
        </div>
      </div>

      {/* Formulario de acceso para los tres roles */}
      <Card className="premium-auth-form">
        <CardHeader>
          <h1 className="text-2xl font-bold leading-7 tracking-tight text-on-surface">
            Iniciar sesión
          </h1>
          <CardDescription>Ingresa con tu correo para continuar a tu panel.</CardDescription>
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
                <p
                  id="login-password-error"
                  role="alert"
                  className="text-xs font-medium text-error"
                >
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
              <span>Tu sesión está protegida.</span>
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
