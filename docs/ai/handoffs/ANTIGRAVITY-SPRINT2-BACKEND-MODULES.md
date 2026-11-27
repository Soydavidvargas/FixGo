# Handoff — ANTIGRAVITY-01 — Módulos Backend Sprint 2 (`PB-07`, `PB-08`, `PB-09`)

- **Identificador de tarea**: `ANTIGRAVITY-01 / SPRINT2-BACKEND-MODULES`
- **Estado**: `COMPLETADO Y VERIFICADO EN SPRINT2/BACKEND (PENDIENTE AUTORIZACIÓN DE MERGE A DEVELOP)`
- **Requisitos asociados**:
  - `PB-07`: `RF-001`, `RF-002`, `RF-003`, `RF-023`, `RNF-001`, `RNF-003`, `RNF-004`, `RN-001`, `RN-002`, `RN-003`, `RN-015`, más hardening `SEC-01`, `SEC-02`, `SEC-04`.
  - `PB-08`: `RF-004`, `RF-005`, `RF-006`, `RF-007`, `RF-008`, `RF-009`, `RN-014`, `RNF-015`.
  - `PB-09`: `RF-013`, `RF-014`, `RF-015`, `RF-016`, `RF-017`, `RF-024`, `RN-004`, `RN-005`, `RN-006`, `RN-007`, `RN-008`, `RN-012`, `RN-013`.
  - Reseñas y Administración: `RF-018`, `RF-019`, `RF-020`, `RF-021`, `RF-022`, `RN-009`, `RN-010`.
- **Rama**: `sprint2/backend` (worktree exclusivo `C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/backend`, sincronizado previamente con `develop` `c34b8a0` mediante `git merge --ff-only`).
- **Commits sobre `develop` (`c34b8a0`)**:
  - `b9c5933` `feat(auth): implementar autenticacion revocable, roles y seguridad PB-07`
  - `d50420c` `feat(catalog): implementar catalogo, perfiles tecnicos, seed y contrato IA PB-08`
  - `956a065` `feat(requests): implementar solicitudes atomicas, resenas y administracion PB-09`
  - `6185fe3` `test(integration): ampliar cobertura admin, perfil tecnico y contrato de montaje IA`
  - *(Más el commit de este handoff)*
- **Integridad del módulo de Codex**: `git diff develop -- backend/src/modules/recommendations/` vacío (`0` modificaciones sobre el módulo Gemini de `CODEX-02`).

---

## 1. Contratos de desbloqueo para CODEX-02 (`PB-10`: `POST /api/v1/recommendations`)

Para montar `POST /api/v1/recommendations` sin duplicar autenticación, rate limiting, manejo de errores ni consultas de catálogo:

### Fábrica de enrutador en `backend/src/app.ts`
`createApp(options)` acepta `recommendationsRouterFactory?: (deps: RecommendationsMountDeps) => Router` y `aiRateLimitMax?: number`, e inyecta:

```typescript
export interface RecommendationsMountDeps {
  env: AppEnv;
  logger: Logger;
  requireAuth: RequestHandler;          // Valida cookie fixgo_session + jti en sessions + user.active === true
  requireClientRole: RequestHandler;    // Exige req.auth.role === 'CLIENT' (403 en otros roles)
  aiRateLimiter: RateLimitRequestHandler; // Límite local 429 en formato OpenAPI { code, message, requestId }
  getActiveCategories: () => Promise<ActiveCategorySummary[]>; // Consulta categories { active: true }
}
```

### Ejemplo de montaje directo para CODEX-02
```typescript
router.post(
  '/recommendations',
  deps.requireAuth,
  deps.requireClientRole,
  deps.aiRateLimiter,
  validateBody(recommendationInputSchema), // opcional o validado por el controlador
  async (req, res, next) => { /* ... llamar RecommendationService con deps.getActiveCategories() ... */ },
);
```

### Rutas, tipos y módulos reutilizables
- **Auth & Sesiones**: `backend/src/middlewares/auth.middleware.ts` (`createAuthMiddleware`, `requireRole`, `assertOwnership`), `backend/src/services/auth.service.ts` (`SESSION_COOKIE_NAME = 'fixgo_session'`, `verifyActiveSession`, `revokeAllUserSessions`), `backend/src/types/express.d.ts` (`req.auth: { userId, role, jti, name, email }`).
- **Catálogo activo**: `backend/src/services/catalog.service.ts` (`getActiveCategoriesForAI(): Promise<ActiveCategorySummary[]>`).
- **Rate limit y errores**: `backend/src/middlewares/rateLimit.middleware.ts` (`createAiRateLimiter`), `backend/src/middlewares/errorHandler.ts` (`createErrorHandler` con salida `{ code, message, requestId }` y `notFoundHandler` genérico), `backend/src/errors/AppError.ts`.

---

## 2. Operaciones OpenAPI implementadas (28 de 29)

Queda montado el 100 % del inventario backend aprobado en `openapi.yaml` excepto `POST /api/v1/recommendations` (reservado para `CODEX-02` mediante `recommendationsRouterFactory`):

| Grupo | Operaciones activas en `sprint2/backend` |
| --- | --- |
| **Salud y docs** | `GET /api/v1/health`, `GET /api/v1/openapi.json`, `GET /api/v1/docs/` |
| **Autenticación (`PB-07`)** | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout` |
| **Perfiles (`PB-08`)** | `GET /api/v1/me`, `PATCH /api/v1/me`, `GET /api/v1/technicians/me`, `PUT /api/v1/technicians/me` |
| **Catálogo público (`PB-08`)** | `GET /api/v1/categories`, `GET /api/v1/services`, `GET /api/v1/technicians`, `GET /api/v1/technicians/{id}` |
| **Solicitudes (`PB-09`)** | `POST /api/v1/requests`, `GET /api/v1/requests`, `GET /api/v1/requests/{id}`, `PATCH /api/v1/requests/{id}/status` |
| **Reseñas (`RF-018/019`)** | `POST /api/v1/requests/{id}/review`, `GET /api/v1/technicians/{id}/reviews` |
| **Administración (`RF-020..022`)** | `GET/POST /api/v1/admin/categories`, `PUT /api/v1/admin/categories/{id}`, `GET/POST /api/v1/admin/services`, `PUT /api/v1/admin/services/{id}`, `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{id}/active`, `GET /api/v1/admin/metrics`, `GET /api/v1/admin/requests` |
| **Pendiente (`PB-10` — CODEX-02)** | `POST /api/v1/recommendations` *(wiring listo en `app.ts`)* |

---

## 3. Dependencias y scripts añadidos

- `backend/package.json` y `package-lock.json`: `bcryptjs@^3.0.3`, `jsonwebtoken@^9.0.3`, `@types/jsonwebtoken@^9.0.10`.
- Scripts CLI añadidos en raíz y `backend/package.json`:
  - `npm run seed` (`backend/src/scripts/seed.ts`): siembra idempotente de 3 categorías y 12 servicios (`SEED_CATALOG` del SRS p. 10), más cuentas ficticias solo si `NODE_ENV === 'development'`.
  - `npm run create-admin` (`backend/src/scripts/create-admin.ts`): aprovisionamiento controlado de cuenta `ADMIN` mediante `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`.
- Hardening aplicado: `SEC-01` (404 sin `originalUrl`, query strings excluidas en `pinoHttp`, sin `err.message` en logs 500), `SEC-02` (`127.0.0.1:27017:27017` en `docker-compose.yml`), `SEC-04` (`Origin` exigido en `production` cuando hay cookie de sesión).

---

## 4. Evidencia real verificada (MongoDB 7 real + todas las suites)

Ejecución realizada en `C:\Users\Aprendiz\Documents\FixGo\CODEX-02-entrega\worktrees\backend` contra contenedor aislado `mongo:7` (`127.0.0.1:27019`, eliminado tras la prueba):

- `npm run typecheck`: código `0` (`tsc --noEmit`).
- `npm run lint`: código `0` (`eslint .`, 0 errores, 0 advertencias).
- `npm run build`: código `0` (`tsc -p tsconfig.build.json`).
- `docker compose config -q`: código `0`.
- `npm run test:coverage` (con `FIXGO_TEST_MONGODB_URI`): código `0` — **13 archivos de prueba aprobados, 70/70 pruebas PASS** (incluidas las suites de `CODEX-02`: `gemini.provider.test.ts`, `recommendations.contract.test.ts`, `recommendations.service.test.ts`, `mongodb.persistence.test.ts`).
  - Cobertura V8: **86,22 % sentencias | 79,20 % ramas | 95,20 % funciones | 86,26 % líneas**.
- `git diff develop -- backend/src/modules/recommendations/`: sin cambios (`0` líneas).

---

## 5. Bloqueos y próxima acción para CODEX-02

- **Sin bloqueos técnicos de backend**.
- **Pendiente de autorización del PO**: aprobar el merge de `sprint2/backend` en `develop`.
- **Próxima acción para CODEX-02** (una vez `sprint2/backend` sea integrado en `develop`):
  1. Sincronizar `sprint2/qa-ai` con `develop`.
  2. Conectar `POST /api/v1/recommendations` vía `recommendationsRouterFactory` en `createApp` usando `RecommendationsMountDeps` (`requireAuth`, `requireClientRole`, `aiRateLimiter`, `getActiveCategories`).
  3. Ejecutar la batería completa de auditoría QA (`API_CONTRACT_REVIEW`, `SECURITY_CHECKLIST`, `TEST_PLAN` AI-01..AI-14, AUTH/PROFILE/REQ/STATE/PRIV/REVIEW/ADMIN) y emitir el dictamen de aceptación de Sprint 2.
