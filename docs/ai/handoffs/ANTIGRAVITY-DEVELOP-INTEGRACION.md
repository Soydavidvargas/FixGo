# Handoff — ANTIGRAVITY-01 — Integración en `develop` (`PB-07`, `PB-08`, `PB-09`)

- **Identificador de tarea**: `ANTIGRAVITY-01 / SPRINT2-DEVELOP-INTEGRACION`
- **Estado**: `INTEGRADO EN DEVELOP (MERGE AUTORIZADO)`
- **Rama integrada**: `develop`
  - Commit de merge de `sprint2/backend` (`1076ace`): `c1adb40` (`merge(sprint2): integrar backend PB-07 a PB-09 en develop`)
  - Base previa de `develop`: `c34b8a0`
  - Rama estable `main`: `664b3dc` (sin cambios, sin push remoto)
- **Requisitos cubiertos en `develop`**:
  - `PB-07`: `RF-001`, `RF-002`, `RF-003`, `RF-023`, `RNF-001`, `RNF-003`, `RNF-004`, `RN-001..RN-003`, `RN-015`, más `SEC-01`, `SEC-02`, `SEC-04`.
  - `PB-08`: `RF-004..RF-009`, `RN-014`, `RNF-015`.
  - `PB-09` + Reseñas + Admin: `RF-013..RF-022`, `RF-024`, `RN-004..RN-010`, `RN-012`, `RN-013`.
- **Módulo Gemini de Codex**: Intacto (`0` modificaciones sobre `backend/src/modules/recommendations/*` ni sus pruebas unitarias).

---

## 1. Módulos funcionales implementados en `develop`

1. **Autenticación y Seguridad (`PB-07`)**:
   - `backend/src/models/user.model.ts`, `session.model.ts`
   - `backend/src/validators/auth.validators.ts` (normalización email, bloqueo rol `ADMIN`, `consent: true`, límite 72 bytes UTF-8)
   - `backend/src/services/auth.service.ts` (`bcryptjs` coste 12, JWT HS256, cookie `fixgo_session` `HttpOnly` + `SameSite=Lax` + `Secure` en prod, revocación por `jti`)
   - `backend/src/middlewares/auth.middleware.ts`, `rateLimit.middleware.ts`, `originGuard.ts`
   - `backend/src/controllers/auth.controller.ts`, `backend/src/routes/auth.routes.ts`, `backend/src/scripts/create-admin.ts`
2. **Perfiles, Catálogo y DIVIPOLA (`PB-08`)**:
   - `backend/src/config/divipola.ts` (33 códigos de departamento y consistencia municipal)
   - `backend/src/models/category.model.ts`, `service.model.ts`, `technicianProfile.model.ts`
   - `backend/src/validators/profile.validators.ts`, `backend/src/services/catalog.service.ts`, `profile.service.ts`
   - `backend/src/controllers/catalog.controller.ts`, `profile.controller.ts`, `routes/catalog.routes.ts`, `routes/profile.routes.ts`
   - `backend/src/scripts/seed.ts` (seed idempotente de 3 categorías y 12 servicios)
3. **Solicitudes, Máquina de Estados, Reseñas y Administración (`PB-09` + `RF-018..022`)**:
   - `backend/src/models/request.model.ts`, `review.model.ts`, `backend/src/modules/requests/stateMachine.ts`
   - `backend/src/validators/request.validators.ts`, `admin.validators.ts`
   - `backend/src/services/request.service.ts`, `review.service.ts`, `admin.service.ts`
   - `backend/src/controllers/{request,review,admin}.controller.ts`, `backend/src/routes/{request,review,admin}.routes.ts`

---

## 2. Contratos de Autenticación, Catálogo y `RecommendationsMountDeps`

### Contrato de Autenticación y Usuario Activo
- Cookie: `fixgo_session` (`HttpOnly`, `SameSite=Lax`, `Secure` en `production`, TTL `SESSION_TTL_SECONDS`).
- Middleware `requireAuth` (`createAuthMiddleware(env.JWT_SECRET)`): verifica firma JWT, sesión existente y no expirada en `sessions` por `jti`, y `user.active === true`. Popula `req.auth`:
  ```typescript
  interface AuthContext {
    userId: string;
    role: 'CLIENT' | 'TECHNICIAN' | 'ADMIN';
    jti: string;
    name: string;
    email: string;
  }
  ```
- Middleware `requireRole('CLIENT')`: devuelve `403 FORBIDDEN` si el rol autenticado no es `CLIENT`.
- Rate limiter `aiRateLimiter` (`createAiRateLimiter`): devuelve `429 RATE_LIMIT_EXCEEDED` con `{ code, message, requestId }`.

### Contrato de Catálogo Activo
- `getActiveCategoriesForAI(): Promise<ActiveCategorySummary[]>` en `backend/src/services/catalog.service.ts`:
  - Consulta `categories` con `{ active: true }`, proyectando `{ id, name, slug, description }` ordenado por `name`.

### `RecommendationsMountDeps` (`backend/src/app.ts`)
```typescript
export interface RecommendationsMountDeps {
  env: AppEnv;
  logger: Logger;
  requireAuth: RequestHandler;
  requireClientRole: RequestHandler;
  aiRateLimiter: RateLimitRequestHandler;
  getActiveCategories: () => Promise<ActiveCategorySummary[]>;
}
```
`CreateAppOptions` expone `recommendationsRouterFactory?: (deps: RecommendationsMountDeps) => Router` y `aiRateLimitMax?: number`.

---

## 3. Instrucciones exactas para que CODEX-02 conecte `POST /api/v1/recommendations`

1. Sincronizar `sprint2/qa-ai` con `develop` (`c1adb40` + este commit).
2. En `backend/src/modules/recommendations/`, crear la fábrica del router (p. ej. `recommendations.routes.ts`) que consuma `RecommendationsMountDeps`:
   ```typescript
   export function createRecommendationsRouter(deps: RecommendationsMountDeps): Router {
     const router = Router();
     const provider = createGeminiRecommendationProvider({
       apiKey: deps.env.GEMINI_API_KEY,
       model: deps.env.GEMINI_MODEL,
     });
     const service = createRecommendationService({ provider, logger: deps.logger });

     router.post(
       '/recommendations',
       deps.requireAuth,
       deps.requireClientRole,
       deps.aiRateLimiter,
       validateBody(recommendationInputSchema),
       async (req, res, next) => {
         try {
           const startedAt = performance.now();
           const activeCategories = await deps.getActiveCategories();
           const elapsedMs = performance.now() - startedAt;
           const remainingMs = Math.max(0, deps.env.AI_TIMEOUT_MS - elapsedMs);

           const result = await service.suggestCategory(req.body as RecommendationInput, {
             requestId: req.requestId,
             userId: req.auth!.userId,
             timeoutMs: remainingMs,
             activeCategories,
           });
           res.status(200).json(result);
         } catch (error) {
           next(error);
         }
       },
     );
     return router;
   }
   ```
3. Conectar `recommendationsRouterFactory: createRecommendationsRouter` como valor por defecto en `createApp` (o inyectarlo desde `server.ts` / `createApp`) y ejecutar `REC-01..REC-13` contra `FIXGO_TEST_MONGODB_URI` (`mongodb://127.0.0.1:<puerto!=27017>/fixgo_test_<32hex>`).
4. **Respuesta a puntos de `CODEX-02-SPRINT2-CONTINUACION-QA-IA.md`**:
   - Usuario validado disponible en `req.auth.userId`.
   - Variable acordada para pruebas aisladas MongoDB: `FIXGO_TEST_MONGODB_URI` (usada uniformemente en `auth.test.ts`, `catalog-and-profiles.test.ts`, `requests-reviews-admin.test.ts` y `mongodb.persistence.test.ts`).

---

## 4. Requisitos funcionales pendientes

- **En Sprint 2**: `PB-10` (`RF-010`, `RF-011`, `RF-012` — montaje de `POST /api/v1/recommendations` + validación HTTP `REC-01..REC-13` por CODEX-02) y cierre de aceptación `PB-11` tras integrar `sprint2/qa-ai`.
- **En Sprint 3 (no iniciado)**: `PB-12..PB-17` (interfaz React/Vite/Tailwind según `DESIGN.md` y mockups).
- **En Sprint 4 (no iniciado)**: `PB-18..PB-22` (pruebas funcionales/rendimiento `RNF-007` p95 < 2 s, accesibilidad `RNF-010`, despliegue `RNF-002` y manuales).

---

## 5. Evidencia real de verificación (pre-merge sobre `1076ace`)

- `npm run lint`: código `0` (`eslint .`, 0 errores, 0 advertencias).
- `npm run typecheck`: código `0` (`tsc --noEmit`).
- `npm run build`: código `0` (`tsc -p tsconfig.build.json`).
- `npm test` (con MongoDB 7 aislado en `127.0.0.1:27019`): **13 archivos / 70 pruebas PASS** (`23.97 s`).
- `git diff --exit-code main -- openapi.yaml`: código `0` (`openapi.yaml` intacto).
- Escaneo de secretos en `sprint2/backend`: `0` coincidencias.
- Solapamiento con `sprint2/qa-ai` (`ff6d18c..185fd3e`): `0` archivos en conflicto.
