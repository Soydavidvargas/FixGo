# Handoff Sprint 3 — Fase 3: Módulo Cliente (`sprint3/frontend-ui`)

- **Base sincronizada**: `develop@dde440b` (autenticación y módulo público conectados por Codex).
- **Alcance**: Interfaces internas del rol `CLIENT` respetando Google Stitch (`05`, `07`, `08`, `12`, `13`, `18`, `19`) y `DESIGN.md`, desacopladas del transporte HTTP mediante propiedades inyectables en `frontend/src/contracts/client.contract.ts`. Sin cambios en `backend/` ni en archivos propiedad de Codex.

---

## 1. Rutas, vistas y contratos para Codex (`frontend/src/contracts/client.contract.ts`)

| Ruta TRD §07 | Componente | Propiedades inyectables para Codex | Endpoints OpenAPI asociados |
|---|---|---|---|
| `/client` | `ClientDashboardPage` | `user?`, `categories?`, `services?`, `requests?`, `isLoading?`, `error?`, `onRetry?()` | `GET /me`, `GET /categories`, `GET /services`, `GET /requests` |
| `/client/profile` | `ClientProfilePage` | `user?`, `isLoading?`, `isSubmitting?`, `error?`, `successMessage?`, `onSubmit?(values)`, `onRetry?()` | `GET /me`, `PATCH /me` |
| `/client/requests` | `ClientRequestsPage` | `requests?`, `services?`, `technicians?`, `isLoading?`, `error?`, `statusFilter?`, `onStatusFilterChange?`, `page?`, `hasNextPage?`, `onPageChange?`, `onRetry?()` | `GET /requests` |
| `/client/requests/new` | `NewRequestPage` | `categories?`, `services?`, `technicians?`, `recommendation?`, `isAiDisabled?`, `isLoadingCatalog?`, `isSubmitting?`, `error?`, `createdRequest?`, `onFiltersChange?`, `onSubmit?(values)`, `onRetry?()` | `GET /categories`, `GET /services`, `GET /technicians`, `POST /requests` (y opcional futuro `POST /recommendations`) |
| `/client/requests/:id` | `ClientRequestDetailPage` | `request?`, `service?`, `technician?`, `review?`, `isLoading?`, `isCancelling?`, `isSubmittingReview?`, `error?`, `actionError?`, `onCancel?(id)`, `onSubmitReview?(id, values)`, `onRetry?()` | `GET /requests/{id}`, `PATCH /requests/{id}/status`, `POST /requests/{id}/review` |

---

## 2. Componentes de dominio compartidos añadidos

- `frontend/src/components/domain/RequestStatusTimeline.tsx`: historial cronológico de `statusHistory`.
- `frontend/src/components/domain/RequestSummaryCard.tsx`: tarjeta de solicitud con estado, municipio DIVIPOLA y acceso al detalle.
- `frontend/src/components/domain/StatCard.tsx`: tarjeta KPI que muestra `—` cuando el valor es `null` o `undefined`.
- `frontend/src/components/domain/PaginationControls.tsx`: controles `Anterior` / `Siguiente` accesibles.

---

## 3. Reglas clave preservadas

- **Gemini deshabilitado**: `NewRequestPage` usa selección manual natural y directa (`isAiDisabled = true` por defecto) sin invocar IA.
- **Privacidad de dirección**: aviso explícito en creación de solicitud de que la dirección exacta solo se revela tras aceptación del técnico.
- **Cancelación y calificación**: solo habilita cancelar en `PENDING`/`ACCEPTED` (con `ConfirmDialog`) y reseña `1–5` estrellas únicamente en `COMPLETED` sin reseña previa.
