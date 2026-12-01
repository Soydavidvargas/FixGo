# Handoff Sprint 3 — Fase 2: Módulo Público (`sprint3/frontend-ui`)

- **Base integrada en `develop`**: `ab119fa` (`merge(sprint3): integrar infraestructura frontend Fase 1 en develop`, que incluye `332d4b2`).
- **Rama actual de trabajo**: `sprint3/frontend-ui` (worktree `CODEX-02-entrega/worktrees/frontend-ui`, sincronizada con `develop@ab119fa`).
- **Alcance**: Interfaces públicas y de autenticación fieles a Google Stitch (`09/10`, `11`, `14`, `15/16`, `25`, `26`) y `DESIGN.md`, desacopladas de transporte HTTP y autenticación (propiedades inyectables para Codex). Sin cambios en `backend/`.

---

## 1. Interfaces, rutas y propiedades para Codex (`frontend/src/contracts/public.contract.ts`)

| Ruta TRD §07 | Componente | Propiedades inyectables para Codex | Endpoints OpenAPI asociados |
|---|---|---|---|
| `/` | `LandingPage` | `categories?`, `isLoadingCategories?`, `onStartSearch?(description)` | `GET /categories` |
| `/services` | `ServicesCatalogPage` | `categories?`, `services?`, `technicians?`, `isLoading?`, `error?`, `filters?`, `onFiltersChange?(next)`, `onRetry?()` | `GET /categories`, `GET /services`, `GET /technicians` |
| `/technicians/:id` | `TechnicianPublicProfilePage` | `technician?`, `categories?`, `reviews?`, `isLoading?`, `error?`, `onRetry?()` | `GET /technicians/{id}`, `GET /technicians/{id}/reviews`, `GET /categories` |
| `/login` | `LoginPage` | `onSubmit?(values: LoginFormValues)`, `isSubmitting?`, `error?` | `POST /auth/login` + `refreshSession()` |
| `/register` | `RegisterPage` | `onSubmit?({ name, email, password, role, consent: true })`, `isSubmitting?`, `error?` | `POST /auth/register` |

---

## 2. Nuevos componentes y helpers disponibles

- `frontend/src/lib/divipola.ts`: `COLOMBIA_DEPARTMENTS` (33 departamentos DIVIPOLA), `COLOMBIA_MUNICIPALITIES`, `getDepartmentName()`, `getMunicipalityName()`, `getMunicipalitiesForDepartment()`.
- `frontend/src/components/domain/DivipolaSelector.tsx`: selects accesibles con reinicio automático de municipio al cambiar departamento y conservación de ceros iniciales.
- `frontend/src/components/domain/RatingStars.tsx`: visualización accesible de calificaciones `1–5`.
- `frontend/src/components/domain/TechnicianCard.tsx`: tarjeta pública de técnico (sin precios COP, chat, GPS ni sellos no verificados).
- `frontend/src/contracts/public.contract.ts`: `loginFormSchema` y `registerFormSchema` (excluye `ADMIN`, exige consentimiento `true` y contraseña `8–72` bytes UTF-8).

---

## 3. Siguiente coordinación

- **Codex**: conectar transporte HTTP (`fetch` con `credentials: 'include'`), `AuthProvider` (`GET /me`, `POST /auth/logout`) y contenedores/hooks sobre `LandingPageProps`, `ServicesCatalogPageProps`, `TechnicianPublicProfilePageProps`, `LoginPageProps` y `RegisterPageProps`.
- **Antigravity (siguiente fase tras autorización)**: Fase 3 — Módulo Cliente (`/client`, `/client/profile`, `/client/requests`, `/client/requests/new` con selección manual garantizada, `/client/requests/:id`).
