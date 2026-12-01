# Handoff Sprint 3 — Fase 1: Infraestructura Frontend (`PB-12`)

- **Rama / Worktree**: `sprint3/frontend-ui` (`CODEX-02-entrega/worktrees/frontend-ui`)
- **Base**: `develop@3a2fdf4`
- **Estado**: Infraestructura React/Vite/Tailwind/shadcn/ui lista para conectar con la capa HTTP/Auth de Codex y avanzar a Fase 2 (Módulo Público). Sin modificaciones sobre `backend/` ni merges a `develop`/`main`.

---

## 1. Archivos añadidos y modificados

- **Workspace raíz**: `package.json` (workspace `"frontend"` y scripts `dev:frontend`, `build:frontend`, `typecheck:frontend`, `lint:frontend`, `test:frontend`), `package-lock.json`.
- **Configuración `@fixgo/frontend`**: `frontend/package.json`, `frontend/index.html`, `frontend/vite.config.ts` (proxy `/api` -> `http://127.0.0.1:3000`, `envPrefix: 'VITE_'`), `frontend/vitest.config.ts`, `frontend/tsconfig*.json`, `frontend/eslint.config.mjs`, `frontend/components.json`, `frontend/tests/setup.ts`.
- **Sistema de diseño y librerías**: `frontend/src/styles/globals.css` (`#00685f`, `#008378`, `#f9f9ff`, `#141c2b`, `Plus Jakarta Sans`, `prefers-reduced-motion`), `frontend/src/vite-env.d.ts`, `frontend/src/lib/{utils,env,roles}.ts` (`VITE_API_BASE_URL`, `getDefaultRouteForRole`).
- **Contratos para Codex**: `frontend/src/contracts/types.ts`, `frontend/src/contracts/auth.contract.ts`, `frontend/src/contracts/ui.contract.ts`.
- **UI base (`shadcn/ui`)**: `frontend/src/components/ui/{button,input,textarea,label,card,badge,alert,dialog,skeleton,switch,checkbox,tabs,select}.tsx`.
- **Componentes de dominio**: `frontend/src/components/domain/{BrandLogo,RequestStatusBadge,EmptyState,ErrorBanner,LoadingState,ConfirmDialog}.tsx`.
- **Layouts, guardas y rutas**: `frontend/src/layouts/{PublicLayout,DashboardLayout}.tsx`, `frontend/src/app/{guards,router,App}.tsx`, `frontend/src/pages/{PlaceholderPage,NotFoundPage}.tsx`, `frontend/src/main.tsx`.
- **Pruebas unitarias/componentes**: `frontend/tests/unit/{components,layouts-and-routing}.test.tsx`.

---

## 2. Contratos e integración para Codex

1. **`AuthContext` (`frontend/src/contracts/auth.contract.ts`)**:
   - Expone `AuthContextValue` (`status: 'loading' | 'authenticated' | 'unauthenticated'`, `user: AuthUser | null`, `refreshSession()`, `logout()`) y hook `useAuth()`.
   - Codex puede proveer su `AuthProvider` envolviendo `<App authValue={...} />` o inyectando `AuthContext.Provider` sobre `<AppRouter />` consumiendo `GET /api/v1/me` y `POST /api/v1/auth/logout` con `credentials: 'include'`.
2. **DTOs (`frontend/src/contracts/types.ts`)**: alineados 1:1 con `openapi.yaml` (`AuthUser`, `ApiError`, `CategoryDto`, `ServiceDto`, `TechnicianPublicDto`, `TechnicianProfileDto`, `ServiceRequestDto`, `ReviewDto`, `RecommendationResultDto`, `AdminMetricsDto`).
3. **Selección manual e IA (`frontend/src/contracts/ui.contract.ts`)**: contrato `ManualCategorySelectionProps` preparado para operar con `GEMINI_ENABLED=false`.

---

## 3. Rutas registradas (TRD §07)

- **Públicas (`PublicLayout`)**: `/`, `/login`, `/register`, `/services`, `/technicians/:id`, `*`.
- **Cliente (`ProtectedRoute` + `RoleRoute(['CLIENT'])` + `DashboardLayout`)**: `/client`, `/client/profile`, `/client/requests`, `/client/requests/new`, `/client/requests/:id`.
- **Técnico (`ProtectedRoute` + `RoleRoute(['TECHNICIAN'])` + `DashboardLayout`)**: `/technician`, `/technician/profile`, `/technician/requests`, `/technician/requests/:id`.
- **Admin (`ProtectedRoute` + `RoleRoute(['ADMIN'])` + `DashboardLayout`)**: `/admin`, `/admin/users`, `/admin/catalog`, `/admin/requests`.

---

## 4. Dependencias de Codex y siguiente fase

- **Codex**: implementar en sus módulos asignados el cliente `fetch` (`credentials: 'include'`), `AuthProvider` (`GET /me`, `POST /auth/logout`) y servicios/hooks para `GET /categories`, `GET /services`, `GET /technicians`, `POST /auth/login` y `POST /auth/register`.
- **Siguiente fase (Antigravity)**: **Fase 2 — Módulo Público** (`/` Landing `26`, `/services` Catálogo y búsqueda `11/25`, `/technicians/:id` Perfil público `14`, `/login` `09/10` y `/register` `15/16`).
