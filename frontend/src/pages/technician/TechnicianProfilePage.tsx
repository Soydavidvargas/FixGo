import { useState, type FormEvent } from 'react';
import { CheckCircle2, Wrench } from 'lucide-react';
import { DivipolaSelector } from '@/components/domain/DivipolaSelector';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  technicianProfileSchema,
  type TechnicianProfileFormValues,
  type TechnicianProfilePageProps,
} from '@/contracts/technician.contract';

type ProfileErrors = Partial<Record<keyof TechnicianProfileFormValues, string>>;

export function TechnicianProfilePage({
  profile = null,
  categories = [],
  isLoading = false,
  isSubmitting = false,
  error = null,
  successMessage = null,
  onSubmit,
  onRetry,
}: TechnicianProfilePageProps) {
  const [draft, setDraft] = useState<Partial<TechnicianProfileFormValues>>({});
  const [fieldErrors, setFieldErrors] = useState<ProfileErrors>({});
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  const activeCategories = categories.filter((c) => c.active);

  const specialtyIds = draft.specialtyIds ?? profile?.specialtyIds ?? [];
  const departmentCode = draft.departmentCode ?? profile?.departmentCode ?? '';
  const municipalityCode = draft.municipalityCode ?? profile?.municipalityCode ?? '';
  const available = draft.available ?? profile?.available ?? false;
  const bio = draft.bio ?? profile?.bio ?? '';
  const experienceYears = draft.experienceYears ?? profile?.experienceYears ?? 0;

  const clearError = (field: keyof TechnicianProfileFormValues) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  const toggleSpecialty = (categoryId: string) => {
    const next = specialtyIds.includes(categoryId)
      ? specialtyIds.filter((id) => id !== categoryId)
      : [...specialtyIds, categoryId];
    setDraft((prev) => ({ ...prev, specialtyIds: next }));
    clearError('specialtyIds');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalSuccess(null);

    const parsed = technicianProfileSchema.safeParse({
      specialtyIds,
      departmentCode,
      municipalityCode,
      available,
      bio,
      experienceYears: Number.isNaN(experienceYears) ? -1 : experienceYears,
    });

    if (!parsed.success) {
      const nextErrors: ProfileErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof TechnicianProfileFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    if (onSubmit) {
      if ((await onSubmit(parsed.data)) === false) return;
      setLocalSuccess('Perfil profesional guardado correctamente.');
    }
  };

  if (isLoading) {
    return <LoadingState label="Cargando perfil profesional..." rows={3} />;
  }

  const resolvedSuccess = successMessage ?? localSuccess;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Perfil profesional
        </h1>
        <p className="text-sm text-on-surface-variant">
          Configura tus especialidades activas, cobertura geográfica DIVIPOLA, experiencia y
          disponibilidad operativa.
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

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-6">
        {/* Specialties (Stitch 23) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Wrench className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Especialidades activas</span>
            </CardTitle>
            <CardDescription>
              Selecciona al menos una categoría en la que prestas servicio domiciliario.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeCategories.length === 0 ? (
              <p className="text-sm text-on-surface-variant">
                No hay categorías activas cargadas para seleccionar.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {activeCategories.map((cat) => {
                  const checked = specialtyIds.includes(cat.id);
                  const checkboxId = `spec-${cat.id}`;
                  return (
                    <label
                      key={cat.id}
                      htmlFor={checkboxId}
                      className="flex cursor-pointer items-start gap-3 rounded-xl border border-outline-variant/70 bg-surface-container-low/40 p-3.5 transition-colors hover:bg-surface-container-low"
                    >
                      <Checkbox
                        id={checkboxId}
                        aria-labelledby={`${checkboxId}-label`}
                        checked={checked}
                        onCheckedChange={() => toggleSpecialty(cat.id)}
                      />
                      <span className="space-y-0.5">
                        <span
                          id={`${checkboxId}-label`}
                          className="block text-sm font-semibold text-on-surface"
                        >
                          {cat.name}
                        </span>
                        {cat.description ? (
                          <span className="block text-xs text-on-surface-variant">
                            {cat.description}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
            {fieldErrors.specialtyIds ? (
              <p className="text-xs font-medium text-error">{fieldErrors.specialtyIds}</p>
            ) : null}
          </CardContent>
        </Card>

        {/* Location, Experience, Bio & Availability */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cobertura, experiencia y disponibilidad</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <DivipolaSelector
              idPrefix="tech-profile"
              allowEmpty={false}
              required
              departmentCode={departmentCode}
              municipalityCode={municipalityCode}
              departmentError={fieldErrors.departmentCode}
              municipalityError={fieldErrors.municipalityCode}
              onDepartmentChange={(nextDept) => {
                setDraft((prev) => ({
                  ...prev,
                  departmentCode: nextDept,
                  municipalityCode: '',
                }));
                clearError('departmentCode');
              }}
              onMunicipalityChange={(nextMuni) => {
                setDraft((prev) => ({ ...prev, municipalityCode: nextMuni }));
                clearError('municipalityCode');
              }}
            />

            <div className="space-y-1.5">
              <Label htmlFor="tech-experience-years">
                Años de experiencia declarada <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="tech-experience-years"
                type="number"
                min={0}
                max={70}
                value={Number.isNaN(experienceYears) ? '' : experienceYears}
                onChange={(e) => {
                  const val = e.target.value === '' ? 0 : Number.parseInt(e.target.value, 10);
                  setDraft((prev) => ({ ...prev, experienceYears: val }));
                  clearError('experienceYears');
                }}
                aria-invalid={Boolean(fieldErrors.experienceYears)}
                aria-describedby={fieldErrors.experienceYears ? 'tech-exp-error' : undefined}
              />
              {fieldErrors.experienceYears ? (
                <p id="tech-exp-error" className="text-xs font-medium text-error">
                  {fieldErrors.experienceYears}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tech-bio">Presentación profesional</Label>
                <span className="text-xs text-on-surface-variant tabular-nums">
                  {bio.trim().length} / 1000
                </span>
              </div>
              <Textarea
                id="tech-bio"
                value={bio}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, bio: e.target.value }));
                  clearError('bio');
                }}
                maxLength={1000}
                placeholder="Describe tu experiencia, tipos de trabajos domiciliarios que realizas y zonas habituales."
              />
              {fieldErrors.bio ? (
                <p className="text-xs font-medium text-error">{fieldErrors.bio}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface-container-low p-4">
              <div>
                <Label
                  id="tech-profile-available-label"
                  htmlFor="tech-profile-available"
                  className="text-sm font-semibold"
                >
                  Disponible para nuevas solicitudes
                </Label>
                <p className="text-xs text-on-surface-variant">
                  Puedes cambiar este estado en cualquier momento desde tu panel operativo.
                </p>
              </div>
              <Switch
                id="tech-profile-available"
                aria-labelledby="tech-profile-available-label"
                checked={available}
                onCheckedChange={(checked) => setDraft((prev) => ({ ...prev, available: checked }))}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando perfil...' : 'Guardar perfil profesional'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
