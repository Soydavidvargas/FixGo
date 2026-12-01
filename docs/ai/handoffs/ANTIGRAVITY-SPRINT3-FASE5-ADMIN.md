# Handoff Sprint 3 — Fase 5: Módulo Administración (`sprint3/frontend-ui`)

- **Base sincronizada**: `develop@dde440b` + Cliente (`df94749`) + Técnico (`a62e53b`).
- **Alcance**: Interfaces internas del rol `ADMIN` respetando Google Stitch (`01`, `02`, `03`, `04`) y `DESIGN.md`, desacopladas mediante propiedades inyectables en `frontend/src/contracts/admin.contract.ts`. Sin cambios en `backend/`.

---

## 1. Rutas, vistas y contratos para Codex (`frontend/src/contracts/admin.contract.ts`)

| Ruta TRD §07 | Componente | Propiedades inyectables para Codex | Endpoints OpenAPI asociados |
|---|---|---|---|
| `/admin` | `AdminDashboardPage` | `metrics?`, `isLoading?`, `error?`, `onRetry?()` | `GET /admin/metrics` |
| `/admin/users` | `AdminUsersPage` | `users?`, `isLoading?`, `isUpdatingUser?`, `error?`, `actionError?`, `roleFilter?`, `activeFilter?`, `onRoleFilterChange?`, `onActiveFilterChange?`, `onToggleUserActive?(id, nextActive)`, `page?`, `hasNextPage?`, `onPageChange?`, `onRetry?()` | `GET /admin/users`, `PATCH /admin/users/{id}/active` |
| `/admin/catalog` | `AdminCatalogPage` | `categories?`, `services?`, `isLoading?`, `isSaving?`, `error?`, `actionError?`, `onCreateCategory?`, `onUpdateCategory?`, `onToggleCategoryActive?`, `onCreateService?`, `onUpdateService?`, `onToggleServiceActive?`, `onRetry?()` | `GET /categories`, `POST/PUT /admin/categories`, `GET /services`, `POST/PUT /admin/services` |
| `/admin/requests` | `AdminRequestsPage` | `requests?`, `categories?`, `services?`, `isLoading?`, `error?`, `statusFilter?`, `categoryFilter?`, `onStatusFilterChange?`, `onCategoryFilterChange?`, `page?`, `hasNextPage?`, `onPageChange?`, `onRetry?()` | `GET /admin/requests`, `GET /categories`, `GET /services` |

---

## 2. Reglas clave preservadas

- **Cero métricas ficticias**: `AdminDashboardPage` renderiza exclusivamente los 4 campos de `AdminMetricsDto` (`—` cuando `metrics` es `null`).
- **Sin eliminación física**: usuarios, categorías y servicios solo permiten activación/desactivación lógica protegida por `ConfirmDialog` (con advertencia explícita SEC-07 al desactivar cuentas `ADMIN`).
- **Router completo**: todas las rutas protegidas de `CLIENT`, `TECHNICIAN` y `ADMIN` en `frontend/src/app/router.tsx` apuntan ya a sus interfaces reales; las rutas públicas de Codex permanecen intactas.
