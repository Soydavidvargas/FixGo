import { useState, type FormEvent } from 'react';
import { FolderPlus, Layers, Pencil, PlusCircle } from 'lucide-react';
import { ConfirmDialog } from '@/components/domain/ConfirmDialog';
import { EmptyState } from '@/components/domain/EmptyState';
import { ErrorBanner } from '@/components/domain/ErrorBanner';
import { LoadingState } from '@/components/domain/LoadingState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  categoryInputSchema,
  serviceInputSchema,
  type AdminCatalogPageProps,
  type CategoryFormValues,
  type ServiceFormValues,
} from '@/contracts/admin.contract';
import type { CategoryDto, ServiceDto } from '@/contracts/types';

function toSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type CategoryErrors = Partial<Record<keyof CategoryFormValues, string>>;
type ServiceErrors = Partial<Record<keyof ServiceFormValues, string>>;

export function AdminCatalogPage({
  categories = [],
  services = [],
  isLoading = false,
  isSaving = false,
  error = null,
  actionError = null,
  onCreateCategory,
  onUpdateCategory,
  onToggleCategoryActive,
  onCreateService,
  onUpdateService,
  onToggleServiceActive,
  onRetry,
}: AdminCatalogPageProps) {
  // Category dialog state
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryDto | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSlugTouched, setCatSlugTouched] = useState(false);
  const [catDescription, setCatDescription] = useState('');
  const [catActive, setCatActive] = useState(true);
  const [catErrors, setCatErrors] = useState<CategoryErrors>({});

  // Service dialog state
  const [svcDialogOpen, setSvcDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceDto | null>(null);
  const [svcCategoryId, setSvcCategoryId] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcDescription, setSvcDescription] = useState('');
  const [svcActive, setSvcActive] = useState(true);
  const [svcErrors, setSvcErrors] = useState<ServiceErrors>({});

  // Toggle confirmation state
  const [pendingToggle, setPendingToggle] = useState<
    | { kind: 'category'; item: CategoryDto; nextActive: boolean }
    | { kind: 'service'; item: ServiceDto; nextActive: boolean }
    | null
  >(null);

  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatSlug('');
    setCatSlugTouched(false);
    setCatDescription('');
    setCatActive(true);
    setCatErrors({});
    setCatDialogOpen(true);
  };

  const openEditCategory = (cat: CategoryDto) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatSlug(cat.slug);
    setCatSlugTouched(true);
    setCatDescription(cat.description ?? '');
    setCatActive(cat.active);
    setCatErrors({});
    setCatDialogOpen(true);
  };

  const openCreateService = () => {
    setEditingService(null);
    setSvcCategoryId(categories[0]?.id ?? '');
    setSvcName('');
    setSvcDescription('');
    setSvcActive(true);
    setSvcErrors({});
    setSvcDialogOpen(true);
  };

  const openEditService = (svc: ServiceDto) => {
    setEditingService(svc);
    setSvcCategoryId(svc.categoryId);
    setSvcName(svc.name);
    setSvcDescription(svc.description ?? '');
    setSvcActive(svc.active);
    setSvcErrors({});
    setSvcDialogOpen(true);
  };

  const handleCategorySubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = categoryInputSchema.safeParse({
      name: catName,
      slug: catSlug,
      description: catDescription,
      active: catActive,
    });

    if (!parsed.success) {
      const next: CategoryErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof CategoryFormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setCatErrors(next);
      return;
    }

    setCatErrors({});
    if (editingCategory && onUpdateCategory) {
      if ((await onUpdateCategory(editingCategory.id, parsed.data)) === false) return;
    } else if (!editingCategory && onCreateCategory) {
      if ((await onCreateCategory(parsed.data)) === false) return;
    }
    setCatDialogOpen(false);
  };

  const handleServiceSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = serviceInputSchema.safeParse({
      categoryId: svcCategoryId,
      name: svcName,
      description: svcDescription,
      active: svcActive,
    });

    if (!parsed.success) {
      const next: ServiceErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ServiceFormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setSvcErrors(next);
      return;
    }

    setSvcErrors({});
    if (editingService && onUpdateService) {
      if ((await onUpdateService(editingService.id, parsed.data)) === false) return;
    } else if (!editingService && onCreateService) {
      if ((await onCreateService(parsed.data)) === false) return;
    }
    setSvcDialogOpen(false);
  };

  const handleConfirmToggle = async () => {
    if (!pendingToggle) return;
    const current = pendingToggle;
    setPendingToggle(null);
    if (current.kind === 'category' && onToggleCategoryActive) {
      await onToggleCategoryActive(current.item, current.nextActive);
    } else if (current.kind === 'service' && onToggleServiceActive) {
      await onToggleServiceActive(current.item, current.nextActive);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface sm:text-3xl">
          Catálogo de categorías y servicios
        </h1>
        <p className="text-sm text-on-surface-variant">
          Administra las especialidades y servicios disponibles mediante activación y desactivación
          lógica (sin borrar históricos).
        </p>
      </div>

      <ErrorBanner error={error} onRetry={onRetry} />
      {!catDialogOpen && !svcDialogOpen ? (
        <ErrorBanner error={actionError} title="Error al guardar en catálogo" />
      ) : null}

      {isLoading ? (
        <LoadingState label="Cargando catálogo administrativo..." rows={3} />
      ) : (
        <Tabs defaultValue="categories">
          <TabsList>
            <TabsTrigger value="categories">Categorías ({categories.length})</TabsTrigger>
            <TabsTrigger value="services">Servicios ({services.length})</TabsTrigger>
          </TabsList>

          {/* Categories Tab (Stitch 01) */}
          <TabsContent value="categories" className="space-y-4">
            <div className="flex justify-end">
              <Button type="button" onClick={openCreateCategory}>
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                <span>Nueva categoría</span>
              </Button>
            </div>

            {categories.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6" />}
                title="No hay categorías registradas"
                description="Crea la primera categoría de servicios para habilitar el catálogo público."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Card key={cat.id} className="flex flex-col justify-between">
                    <CardHeader className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {cat.slug}
                        </Badge>
                        <Badge variant={cat.active ? 'success' : 'outline'}>
                          {cat.active ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </div>
                      <CardTitle className="text-lg">{cat.name}</CardTitle>
                      <CardDescription>
                        {cat.description ?? 'Sin descripción registrada.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditCategory(cat)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={cat.active ? 'destructive' : 'default'}
                        disabled={isSaving}
                        onClick={() =>
                          setPendingToggle({
                            kind: 'category',
                            item: cat,
                            nextActive: !cat.active,
                          })
                        }
                      >
                        {cat.active ? 'Desactivar' : 'Activar'}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Services Tab */}
          <TabsContent value="services" className="space-y-4">
            <div className="flex justify-end">
              <Button type="button" onClick={openCreateService}>
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Nuevo servicio</span>
              </Button>
            </div>

            {services.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6" />}
                title="No hay servicios registrados"
                description="Agrega un servicio asociado a una categoría existente."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => (
                  <Card key={svc.id} className="flex flex-col justify-between">
                    <CardHeader className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="secondary">
                          {categoryNameMap.get(svc.categoryId) ?? svc.categoryId}
                        </Badge>
                        <Badge variant={svc.active ? 'success' : 'outline'}>
                          {svc.active ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>
                      <CardTitle className="text-lg">{svc.name}</CardTitle>
                      <CardDescription>
                        {svc.description ?? 'Sin descripción registrada.'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditService(svc)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={svc.active ? 'destructive' : 'default'}
                        disabled={isSaving}
                        onClick={() =>
                          setPendingToggle({
                            kind: 'service',
                            item: svc,
                            nextActive: !svc.active,
                          })
                        }
                      >
                        {svc.active ? 'Desactivar' : 'Activar'}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Category Create/Edit Dialog */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent>
          <ErrorBanner error={actionError} title="Error al guardar en catálogo" />
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
            <DialogDescription>
              Define nombre, identificador slug y visibilidad en el catálogo.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleCategorySubmit(e)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Nombre</Label>
              <Input
                id="cat-name"
                value={catName}
                onChange={(e) => {
                  const val = e.target.value;
                  setCatName(val);
                  if (!editingCategory && !catSlugTouched) {
                    setCatSlug(toSlug(val));
                  }
                }}
                maxLength={80}
              />
              {catErrors.name ? (
                <p className="text-xs font-medium text-error">{catErrors.name}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-slug">Slug</Label>
              <Input
                id="cat-slug"
                value={catSlug}
                onChange={(e) => {
                  setCatSlugTouched(true);
                  setCatSlug(e.target.value);
                }}
                placeholder="ej. plomeria-residencial"
              />
              {catErrors.slug ? (
                <p className="text-xs font-medium text-error">{catErrors.slug}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-description">Descripción</Label>
              <Textarea
                id="cat-description"
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
                maxLength={500}
              />
              {catErrors.description ? (
                <p className="text-xs font-medium text-error">{catErrors.description}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-surface-container-low p-3">
              <Label id="cat-active-label" htmlFor="cat-active">
                Categoría activa
              </Label>
              <Switch
                id="cat-active"
                aria-labelledby="cat-active-label"
                checked={catActive}
                onCheckedChange={setCatActive}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setCatDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Guardando...' : 'Guardar categoría'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Service Create/Edit Dialog */}
      <Dialog open={svcDialogOpen} onOpenChange={setSvcDialogOpen}>
        <DialogContent>
          <ErrorBanner error={actionError} title="Error al guardar en catálogo" />
          <DialogHeader>
            <DialogTitle>{editingService ? 'Editar servicio' : 'Nuevo servicio'}</DialogTitle>
            <DialogDescription>
              Asocia el servicio a una categoría y define su descripción.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleServiceSubmit(e)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="svc-category">Categoría</Label>
              <Select
                id="svc-category"
                value={svcCategoryId}
                onChange={(e) => setSvcCategoryId(e.target.value)}
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
              {svcErrors.categoryId ? (
                <p className="text-xs font-medium text-error">{svcErrors.categoryId}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-name">Nombre del servicio</Label>
              <Input
                id="svc-name"
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                maxLength={100}
              />
              {svcErrors.name ? (
                <p className="text-xs font-medium text-error">{svcErrors.name}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-description">Descripción</Label>
              <Textarea
                id="svc-description"
                value={svcDescription}
                onChange={(e) => setSvcDescription(e.target.value)}
                maxLength={500}
              />
              {svcErrors.description ? (
                <p className="text-xs font-medium text-error">{svcErrors.description}</p>
              ) : null}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-surface-container-low p-3">
              <Label id="svc-active-label" htmlFor="svc-active">
                Servicio activo
              </Label>
              <Switch
                id="svc-active"
                aria-labelledby="svc-active-label"
                checked={svcActive}
                onCheckedChange={setSvcActive}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setSvcDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Guardando...' : 'Guardar servicio'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Logical Activation/Deactivation Confirmation */}
      <ConfirmDialog
        open={pendingToggle !== null}
        onOpenChange={(open) => {
          if (!open) setPendingToggle(null);
        }}
        title={
          pendingToggle?.nextActive
            ? `¿Activar ${pendingToggle.item.name}?`
            : `¿Desactivar ${pendingToggle?.item.name ?? 'este elemento'}?`
        }
        description={
          pendingToggle?.nextActive
            ? 'Volverá a mostrarse en el catálogo público y en nuevas solicitudes.'
            : 'Se ocultará para nuevas solicitudes sin eliminar registros históricos asociados.'
        }
        confirmLabel={pendingToggle?.nextActive ? 'Sí, activar' : 'Sí, desactivar'}
        cancelLabel="Cancelar"
        destructive={pendingToggle?.nextActive === false}
        isLoading={isSaving}
        onConfirm={handleConfirmToggle}
      />
    </div>
  );
}
