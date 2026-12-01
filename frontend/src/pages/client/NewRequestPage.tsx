import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Info,
  MapPin,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { DivipolaSelector } from '@/components/domain/DivipolaSelector';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  createRequestSchema,
  type CreateRequestFormValues,
  type NewRequestPageProps,
} from '@/contracts/client.contract';
import { getDepartmentName, getMunicipalityName } from '@/lib/divipola';
import { cn } from '@/lib/utils';

type FieldErrors = Partial<Record<keyof CreateRequestFormValues, string>>;

export function NewRequestPage({
  categories = [],
  services = [],
  technicians = [],
  recommendation = null,
  isAiDisabled = true,
  isLoadingCatalog = false,
  isSubmitting = false,
  error = null,
  createdRequest = null,
  submissionUncertain = false,
  onFiltersChange,
  onSubmit,
  onRetry,
}: NewRequestPageProps) {
  const [searchParams] = useSearchParams();
  const initialCategoryId = searchParams.get('categoryId') ?? '';
  const initialServiceId = searchParams.get('serviceId') ?? '';
  const initialTechnicianId = searchParams.get('technicianId') ?? '';

  const [categoryIdState, setCategoryId] = useState(initialCategoryId);
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [technicianId, setTechnicianId] = useState(initialTechnicianId);
  const [description, setDescription] = useState('');
  const [departmentCode, setDepartmentCode] = useState('');
  const [municipalityCode, setMunicipalityCode] = useState('');
  const [address, setAddress] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const activeCategories = categories.filter((c) => c.active);
  const activeServices = services.filter((s) => s.active);
  const categoryId =
    categoryIdState || activeServices.find((s) => s.id === serviceId)?.categoryId || '';

  const compatibleServices = categoryId
    ? activeServices.filter((s) => s.categoryId === categoryId)
    : activeServices;

  const filteredTechnicians = technicians.filter((tech) => {
    if (tech.available !== true) return false;
    if (categoryId && tech.specialtyIds && tech.specialtyIds.length > 0) {
      if (!tech.specialtyIds.includes(categoryId)) return false;
    }
    if (departmentCode && tech.departmentCode && tech.departmentCode !== departmentCode) {
      return false;
    }
    if (municipalityCode && tech.municipalityCode && tech.municipalityCode !== municipalityCode) {
      return false;
    }
    return true;
  });

  const emitFilterUpdate = (next: {
    categoryId: string;
    departmentCode: string;
    municipalityCode: string;
  }) => {
    onFiltersChange?.(next);
  };

  const clearError = (field: keyof CreateRequestFormValues) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  const handleCategoryPick = (nextCategoryId: string) => {
    if (nextCategoryId !== categoryId) {
      setServiceId('');
      setTechnicianId('');
    }
    setCategoryId(nextCategoryId);
    clearError('categoryId');
    emitFilterUpdate({ categoryId: nextCategoryId, departmentCode, municipalityCode });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submissionUncertain) return;
    const candidate = {
      categoryId,
      serviceId,
      technicianId,
      description,
      departmentCode,
      municipalityCode,
      address,
    };

    const parsed = createRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CreateRequestFormValues | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    if (onSubmit) {
      await onSubmit(parsed.data);
    }
  };

  if (createdRequest) {
    const selectedService = activeServices.find((s) => s.id === createdRequest.serviceId);
    const deptName = getDepartmentName(createdRequest.location.departmentCode);
    const muniName = getMunicipalityName(createdRequest.location.municipalityCode);

    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="border-emerald-300 bg-surface-container-lowest">
          <CardHeader className="space-y-3">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">Solicitud registrada correctamente</CardTitle>
            <CardDescription>
              Tu solicitud quedó en estado Pendiente y el técnico recibirá únicamente tu municipio
              hasta que decida aceptarla.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-3 rounded-xl bg-surface-container-low p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">Servicio</dt>
                <dd className="font-medium text-on-surface">
                  {selectedService?.name ?? createdRequest.serviceId}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-on-surface-variant">Ubicación</dt>
                <dd className="font-medium text-on-surface">
                  {muniName}, {deptName}
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link to={`/client/requests/${createdRequest.id}`}>Ver detalle y seguimiento</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/client/requests">Ir a mis solicitudes</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const chosenCategory = activeCategories.find((c) => c.id === categoryId);
  const chosenService = activeServices.find((s) => s.id === serviceId);
  const chosenTechnician = technicians.find((t) => t.id === technicianId);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Solicitar servicio
        </h1>
        <p className="text-sm text-on-surface-variant">
          Selecciona manualmente la categoría, describe tu necesidad, indica tu ubicación y elige un
          técnico disponible.
        </p>
      </div>

      {/* Explicit Manual Selection Banner (Gemini disabled by PO) */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-surface-container-low p-4 text-sm text-on-surface"
      >
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold">
            {isAiDisabled
              ? 'Selección manual de especialidad activa'
              : 'Asistencia de clasificación disponible'}
          </p>
          <p className="text-xs text-on-surface-variant">
            {recommendation?.explanation ??
              'La recomendación automática por IA está deshabilitada temporalmente. Puedes elegir tu categoría y servicio directamente con total precisión.'}
          </p>
        </div>
      </div>

      {submissionUncertain ? (
        <div className="space-y-3">
          <ErrorBanner error="No pudimos confirmar si tu solicitud se guardó. Revisa el historial antes de enviarla otra vez." />
          <Button asChild variant="secondary">
            <Link to="/client/requests">Consultar historial</Link>
          </Button>
        </div>
      ) : (
        <ErrorBanner error={error} onRetry={onRetry} />
      )}

      {isLoadingCatalog ? (
        <LoadingState label="Cargando categorías, servicios y técnicos..." rows={3} />
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-6">
          {/* Section 1: Category, Service & Description (Stitch 18) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Wrench className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>1. Categoría, servicio y descripción del problema</span>
              </CardTitle>
              <CardDescription>
                Elige la categoría que mejor corresponda a tu requerimiento domiciliario.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>
                  Categoría <span aria-hidden="true">*</span>
                </Label>
                {activeCategories.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">
                    No hay categorías activas cargadas en este momento.
                  </p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {activeCategories.map((cat) => {
                      const selected = categoryId === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleCategoryPick(cat.id)}
                          className={cn(
                            'flex min-h-12 cursor-pointer flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors',
                            selected
                              ? 'border-primary bg-primary/10 text-on-surface'
                              : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low',
                          )}
                        >
                          <span className="text-sm font-semibold text-on-surface">{cat.name}</span>
                          {cat.description ? (
                            <span className="line-clamp-2 text-xs text-on-surface-variant">
                              {cat.description}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
                {fieldErrors.categoryId ? (
                  <p className="text-xs font-medium text-error">{fieldErrors.categoryId}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="request-service">
                  Servicio compatible <span aria-hidden="true">*</span>
                </Label>
                <Select
                  id="request-service"
                  value={serviceId}
                  aria-invalid={Boolean(fieldErrors.serviceId)}
                  aria-describedby={fieldErrors.serviceId ? 'request-service-error' : undefined}
                  onChange={(e) => {
                    const nextSvcId = e.target.value;
                    setServiceId(nextSvcId);
                    clearError('serviceId');
                    const svc = activeServices.find((s) => s.id === nextSvcId);
                    if (svc && svc.categoryId !== categoryId) {
                      setCategoryId(svc.categoryId);
                      clearError('categoryId');
                      emitFilterUpdate({
                        categoryId: svc.categoryId,
                        departmentCode,
                        municipalityCode,
                      });
                    }
                  }}
                >
                  <option value="">Selecciona un servicio</option>
                  {compatibleServices.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.name}
                    </option>
                  ))}
                </Select>
                {fieldErrors.serviceId ? (
                  <p id="request-service-error" className="text-xs font-medium text-error">
                    {fieldErrors.serviceId}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="request-description">
                    Describe qué necesitas reparar <span aria-hidden="true">*</span>
                  </Label>
                  <span className="text-xs text-on-surface-variant tabular-nums">
                    {description.trim().length} / 1000
                  </span>
                </div>
                <Textarea
                  id="request-description"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearError('description');
                  }}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={
                    fieldErrors.description ? 'request-description-error' : undefined
                  }
                  placeholder="Ej. Tengo una fuga debajo del lavaplatos de la cocina y necesito cambio de sifón."
                  maxLength={1000}
                />
                {fieldErrors.description ? (
                  <p id="request-description-error" className="text-xs font-medium text-error">
                    {fieldErrors.description}
                  </p>
                ) : (
                  <p className="text-xs text-on-surface-variant">Mínimo 10 caracteres.</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Location & Privacy (Stitch 19) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>2. Ubicación de la visita</span>
              </CardTitle>
              <CardDescription>
                Selecciona departamento y municipio DIVIPOLA e indica la dirección del domicilio.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <DivipolaSelector
                idPrefix="new-request"
                resetMunicipalityOnDepartmentChange={false}
                allowEmpty={false}
                required
                departmentCode={departmentCode}
                municipalityCode={municipalityCode}
                departmentError={fieldErrors.departmentCode}
                municipalityError={fieldErrors.municipalityCode}
                onDepartmentChange={(nextDept) => {
                  setDepartmentCode(nextDept);
                  setMunicipalityCode('');
                  setTechnicianId('');
                  clearError('departmentCode');
                  emitFilterUpdate({
                    categoryId,
                    departmentCode: nextDept,
                    municipalityCode: '',
                  });
                }}
                onMunicipalityChange={(nextMuni) => {
                  setMunicipalityCode(nextMuni);
                  setTechnicianId('');
                  clearError('municipalityCode');
                  emitFilterUpdate({
                    categoryId,
                    departmentCode,
                    municipalityCode: nextMuni,
                  });
                }}
              />

              <div className="space-y-1.5">
                <Label htmlFor="request-address">
                  Dirección exacta <span aria-hidden="true">*</span>
                </Label>
                <Input
                  id="request-address"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    clearError('address');
                  }}
                  aria-invalid={Boolean(fieldErrors.address)}
                  aria-describedby={fieldErrors.address ? 'request-address-error' : undefined}
                  placeholder="Ej. Calle 45 # 18-24 Apto 302"
                  maxLength={200}
                />
                {fieldErrors.address ? (
                  <p id="request-address-error" className="text-xs font-medium text-error">
                    {fieldErrors.address}
                  </p>
                ) : null}
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-surface-container-low p-3 text-xs text-on-surface-variant">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Tu dirección exacta es privada y solo se revela al técnico después de que acepte
                  la solicitud.
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Section 3: Technician Selection (Stitch 05) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>3. Selecciona un técnico disponible</span>
              </CardTitle>
              <CardDescription>
                Profesionales compatibles con la categoría y ubicación seleccionadas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {filteredTechnicians.length === 0 ? (
                <EmptyState
                  title="No hay técnicos disponibles para estos criterios"
                  description="Prueba cambiando de municipio o explorando otra categoría para ver especialistas compatibles."
                />
              ) : (
                <div
                  role="radiogroup"
                  aria-label="Técnicos disponibles"
                  className="grid gap-3 md:grid-cols-2"
                >
                  {filteredTechnicians.map((tech) => {
                    const selected = technicianId === tech.id;
                    const deptLabel = tech.departmentCode
                      ? getDepartmentName(tech.departmentCode)
                      : 'Ubicación por confirmar';
                    const muniLabel = tech.municipalityCode
                      ? getMunicipalityName(tech.municipalityCode)
                      : '';
                    const loc =
                      muniLabel && muniLabel !== deptLabel
                        ? `${muniLabel}, ${deptLabel}`
                        : deptLabel;

                    return (
                      <div
                        key={tech.id}
                        className={cn(
                          'flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors',
                          selected
                            ? 'border-primary bg-primary/5'
                            : 'border-outline-variant bg-surface-container-lowest',
                        )}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-on-surface">{tech.name}</p>
                            <Badge variant={tech.available === true ? 'success' : 'outline'}>
                              {tech.available === true ? 'Disponible' : 'Perfil parcial'}
                            </Badge>
                          </div>
                          <p className="text-xs text-on-surface-variant">{loc}</p>
                          {tech.bio ? (
                            <p className="line-clamp-2 text-xs text-on-surface-variant">
                              {tech.bio}
                            </p>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <Link
                            to={`/technicians/${tech.id}`}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            Ver perfil público
                          </Link>
                          <Button
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            size="sm"
                            variant={selected ? 'default' : 'secondary'}
                            onClick={() => {
                              setTechnicianId(tech.id);
                              clearError('technicianId');
                            }}
                          >
                            {selected ? 'Seleccionado' : 'Seleccionar técnico'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {fieldErrors.technicianId ? (
                <p className="text-xs font-medium text-error">{fieldErrors.technicianId}</p>
              ) : null}
            </CardContent>
          </Card>

          {/* Section 4: Confirmation & Submit */}
          <Card className="border-primary/25">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ClipboardCheck className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>4. Confirmación y envío</span>
              </CardTitle>
              <CardDescription>
                Revisa los datos antes de confirmar tu solicitud de servicio.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-3 rounded-xl bg-surface-container-low p-4 text-xs sm:grid-cols-3">
                <div>
                  <dt className="font-semibold text-on-surface-variant">Categoría / Servicio</dt>
                  <dd className="mt-0.5 text-sm font-medium text-on-surface">
                    {chosenCategory?.name ?? 'Sin categoría'} ·{' '}
                    {chosenService?.name ?? 'Sin servicio'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-on-surface-variant">Técnico seleccionado</dt>
                  <dd className="mt-0.5 text-sm font-medium text-on-surface">
                    {chosenTechnician?.name ?? 'Pendiente de selección'}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-on-surface-variant">Municipio</dt>
                  <dd className="mt-0.5 text-sm font-medium text-on-surface">
                    {municipalityCode
                      ? `${getMunicipalityName(municipalityCode)}, ${getDepartmentName(departmentCode)}`
                      : 'Pendiente de selección'}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button asChild type="button" variant="secondary">
                  <Link to="/client/requests">Cancelar</Link>
                </Button>
                <Button type="submit" size="lg" disabled={isSubmitting || submissionUncertain}>
                  {isSubmitting ? 'Enviando solicitud...' : 'Confirmar solicitud'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  );
}
