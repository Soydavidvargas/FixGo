# Handoff Sprint 3 — Fase 4: Módulo Técnico (`sprint3/frontend-ui`)

- **Base sincronizada**: `develop@dde440b` + módulo Cliente (`df94749`).
- **Alcance**: Interfaces internas del rol `TECHNICIAN` respetando Google Stitch (`20/21`, `22`, `23`, `24`) y `DESIGN.md`, desacopladas del transporte HTTP mediante propiedades inyectables en `frontend/src/contracts/technician.contract.ts`. Sin cambios en `backend/`.

---

## 1. Rutas, vistas y contratos para Codex (`frontend/src/contracts/technician.contract.ts`)

| Ruta TRD §07 | Componente | Propiedades inyectables para Codex | Endpoints OpenAPI asociados |
|---|---|---|---|
| `/technician` | `TechnicianDashboardPage` | `profile?`, `requests?`, `services?`, `reviews?`, `isLoading?`, `isTogglingAvailability?`, `error?`, `onToggleAvailability?(available)`, `onRetry?()` | `GET /technicians/me`, `PUT /technicians/me`, `GET /requests`, `GET /technicians/{id}/reviews` |
| `/technician/profile` | `TechnicianProfilePage` | `profile?`, `categories?`, `isLoading?`, `isSubmitting?`, `error?`, `successMessage?`, `onSubmit?(values)`, `onRetry?()` | `GET /technicians/me`, `PUT /technicians/me`, `GET /categories` |
| `/technician/requests` | `TechnicianRequestsPage` | `requests?`, `services?`, `isLoading?`, `error?`, `statusFilter?`, `onStatusFilterChange?`, `page?`, `hasNextPage?`, `onPageChange?`, `onRetry?()` | `GET /requests` |
| `/technician/requests/:id` | `TechnicianRequestDetailPage` | `request?`, `service?`, `review?`, `isLoading?`, `isUpdatingStatus?`, `error?`, `actionError?`, `onTransitionStatus?(id, nextStatus)`, `onRetry?()` | `GET /requests/{id}`, `PATCH /requests/{id}/status`, `GET /technicians/{id}/reviews` |

---

## 2. Reglas clave preservadas

- **Privacidad de dirección exacta**: `TechnicianRequestDetailPage` oculta `request.location.address` mientras `status` sea `PENDING` o `REJECTED` (mostrando aviso de protección) y solo la revela cuando el estado permite su exposición y el servidor la incluye.
- **Transiciones atómicas**: botones contextuales según máquina de estados (`PENDING` → `ACCEPTED`/`REJECTED`, `ACCEPTED` → `IN_PROGRESS`, `IN_PROGRESS` → `COMPLETED`) con `ConfirmDialog` en rechazo y finalización.
- **Métricas honestas**: reseñas listadas bajo `"Reseñas visibles (N)"` sin inventar promedios o totales globales no devueltos por el backend.
