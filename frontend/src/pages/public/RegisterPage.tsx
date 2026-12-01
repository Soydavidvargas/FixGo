import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, User, Wrench } from 'lucide-react';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { registerFormSchema, type RegisterPageProps } from '@/contracts/public.contract';
import { cn } from '@/lib/utils';

type RegisterErrors = Partial<
  Record<'name' | 'email' | 'password' | 'confirmPassword' | 'consent', string>
>;

export function RegisterPage({ onSubmit, isSubmitting = false, error = null }: RegisterPageProps) {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'TECHNICIAN' ? 'TECHNICIAN' : 'CLIENT';

  const [role, setRole] = useState<'CLIENT' | 'TECHNICIAN'>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = registerFormSchema.safeParse({
      role,
      name,
      email,
      password,
      confirmPassword,
      consent,
    });

    if (!parsed.success) {
      const nextErrors: RegisterErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof RegisterErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    if (onSubmit) {
      await onSubmit({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        role: parsed.data.role,
        consent: true,
      });
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl items-start gap-8 py-4 lg:grid-cols-12 lg:py-8">
      <Card className="lg:col-span-7">
        <CardHeader>
          <Badge variant="secondary" className="w-fit">
            Registro directo FixGo
          </Badge>
          <h1 className="text-2xl font-bold leading-7 tracking-tight text-on-surface">
            Crea tu cuenta
          </h1>
          <CardDescription>
            Elige cómo deseas usar FixGo y completa tus datos básicos.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
            <ErrorBanner title="No pudimos completar el registro" error={error} />

            {/* Exclusive Role Selection: CLIENT or TECHNICIAN only (RN-002) */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-on-surface">
                ¿Cómo deseas usar FixGo? <span aria-hidden="true">*</span>
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    value: 'CLIENT' as const,
                    title: 'Cliente',
                    desc: 'Busco técnicos y gestiono mis solicitudes.',
                    Icon: User,
                  },
                  {
                    value: 'TECHNICIAN' as const,
                    title: 'Técnico especialista',
                    desc: 'Ofrezco mis servicios en mi municipio.',
                    Icon: Wrench,
                  },
                ].map((opt) => {
                  const selected = role === opt.value;
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setRole(opt.value)}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
                        selected
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                          selected
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-low text-on-surface-variant',
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-on-surface">
                          {opt.title}
                        </span>
                        <span className="block text-xs text-on-surface-variant">{opt.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor="reg-name">
                Nombre completo <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="reg-name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Carlos Mario Ramírez"
                required
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'reg-name-error' : undefined}
              />
              {fieldErrors.name ? (
                <p id="reg-name-error" role="alert" className="text-xs font-medium text-error">
                  {fieldErrors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">
                Correo electrónico <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contacto@ejemplo.com"
                required
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'reg-email-error' : undefined}
              />
              {fieldErrors.email ? (
                <p id="reg-email-error" role="alert" className="text-xs font-medium text-error">
                  {fieldErrors.email}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="reg-password">
                  Contraseña <span aria-hidden="true">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 12 caracteres"
                    required
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'reg-password-error' : undefined}
                    className="pr-11"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p id="reg-password-error" role="alert" className="text-xs font-medium text-error">
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm-password">
                  Confirmar contraseña <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite tu contraseña"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword ? 'reg-confirm-password-error' : undefined
                  }
                />
                {fieldErrors.confirmPassword ? (
                  <p
                    id="reg-confirm-password-error"
                    role="alert"
                    className="text-xs font-medium text-error"
                  >
                    {fieldErrors.confirmPassword}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-start gap-2.5">
                <Checkbox
                  id="reg-consent"
                  checked={consent}
                  onCheckedChange={(checked) => setConsent(checked === true)}
                  aria-labelledby="reg-consent-label"
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.consent)}
                  aria-describedby={fieldErrors.consent ? 'reg-consent-error' : undefined}
                />
                <Label
                  id="reg-consent-label"
                  htmlFor="reg-consent"
                  className="text-xs leading-5 text-on-surface-variant"
                >
                  Acepto el tratamiento de mis datos personales conforme a la Ley 1581 de 2012 de
                  Colombia exclusivamente para la gestión de servicios en FixGo.
                </Label>
              </div>
              {fieldErrors.consent ? (
                <p id="reg-consent-error" role="alert" className="text-xs font-medium text-error">
                  {fieldErrors.consent}
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
            </Button>

            <p className="border-t border-outline-variant/60 pt-4 text-center text-sm text-on-surface-variant">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="font-semibold text-primary hover:underline">
                Inicia sesión aquí
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>

      {/* Side Summary (Stitch 16) */}
      <div className="space-y-4 lg:col-span-5">
        <Card className="bg-surface-container-low/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Seguridad y privacidad de tu cuenta</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-on-surface-variant">
            <p>· Registro directo disponible únicamente para Cliente o Técnico.</p>
            <p>· Tu contraseña se almacena cifrada en el servidor y nunca se expone.</p>
            <p>
              · La dirección de servicio solo se comparte con el técnico cuando acepta tu solicitud.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
