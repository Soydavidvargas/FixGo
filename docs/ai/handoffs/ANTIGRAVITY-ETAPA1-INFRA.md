# Handoff — ANTIGRAVITY-01 — Etapa 0 y Etapa 1 (Infraestructura)

- **Identificador de tarea**: `SPRINT2-ETAPA0-ETAPA1-INFRA` (trazabilidad base `PB-06` parcial: estructura API, Express, Docker Compose, OpenAPI/Swagger, observabilidad, contrato Gemini para Codex).
- **Estado**: `COMPLETADO CON BLOQUEOS DE ENTORNO/GIT DOCUMENTADOS` (implementación de infraestructura y pruebas unitarias/integración aprobadas; verificación contra MongoDB vivo y operación de ramas Git pendientes de autorización/inicio de daemon).
- **Requisitos asociados**: `RNF-003`, `RNF-005`, `RNF-008`, `RNF-009`, `RNF-011`, `RNF-012`, `RNF-013`, `RNF-014`, `RF-010`, `RF-011`, `RF-012`, `RN-011`, `PB-06`, `PB-10` (contrato).
- **Rama**: `main` (sin commit inicial en el repositorio aún; no se crearon `develop` ni `sprint2/backend` sin autorización del PO para el commit base de Sprint 1).
- **Commit**: `Sin commit` (pendiente autorización explícita del PO para crear el commit base Sprint 1 en `main`, ramificar `develop` y `sprint2/backend`, y crear worktree separado para Codex).

## Archivos modificados / creados

Todos los 17 archivos de Sprint 1 previamente en staging permanecen **intactos** (`git diff --name-only` vacío).

### Nuevos archivos de infraestructura y configuración
- `package.json` (raíz monorepo `npm workspaces`, scripts delegados a `@fixgo/backend`).
- `package-lock.json` (lockfile generado por `npm install`).
- `.prettierrc.json` y `.prettierignore`.
- `docker-compose.yml` (servicio `mongodb` con imagen `mongo:7`, puerto `27017`, volumen `fixgo_mongodb_data` y healthcheck `mongosh`).
- `backend/package.json` (`@fixgo/backend`, TypeScript `5.8.3`, Express `5.3.0`, Mongoose `9.13.1`, Zod `4.6.7`, Vitest `5.1.2`, Supertest `7.3.2`, ESLint `10.15.0`).
- `backend/tsconfig.json` y `backend/tsconfig.build.json` (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `NodeNext`).
- `backend/eslint.config.mjs` (`no-console: error`, `no-explicit-any: error`, `eslint-config-prettier`).
- `backend/vitest.config.ts` (cobertura `@vitest/coverage-v8`).

### Nuevos archivos fuente (`backend/src/`)
- `backend/src/types/express.d.ts` (extensión `Request.requestId`).
- `backend/src/config/env.ts` (`envSchema`, `AppEnv`, `parseEnv`, `loadEnv`).
- `backend/src/config/logger.ts` (`REDACTED_PATHS`, `createLogger` con Pino y redacción de PII/secretos).
- `backend/src/config/database.ts` (`connectDatabase`, `disconnectDatabase`, `checkDatabaseHealth`).
- `backend/src/config/openapi.ts` (`loadOpenApiSpec` leyendo `openapi.yaml`).
- `backend/src/errors/AppError.ts` (`AppError`, `BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `TooManyRequestsError`, `InternalServerError`).
- `backend/src/middlewares/requestId.ts` (`requestIdMiddleware`).
- `backend/src/middlewares/originGuard.ts` (`createOriginGuard`).
- `backend/src/middlewares/errorHandler.ts` (`notFoundHandler`, `createErrorHandler`).
- `backend/src/controllers/health.controller.ts` y `backend/src/routes/health.routes.ts`.
- `backend/src/modules/recommendations/recommendations.contract.ts` (contrato compartido para el módulo Gemini de Codex).
- `backend/src/app.ts` (`createApp` desacoplada del servidor HTTP).
- `backend/src/server.ts` (arranque HTTP + conexión MongoDB + `SIGINT`/`SIGTERM` shutdown).

### Nuevas pruebas (`backend/tests/`)
- `backend/tests/unit/env.test.ts` (6 pruebas).
- `backend/tests/unit/recommendations.contract.test.ts` (9 pruebas).
- `backend/tests/unit/logger-and-errors.test.ts` (2 pruebas).
- `backend/tests/integration/infra.test.ts` (10 pruebas Supertest).

## Interfaces disponibles

### Endpoints activos en Etapa 1
- `GET /api/v1/health` → `200 { "status": "ok" }` o `500 { "code": "DATABASE_UNAVAILABLE", "message": "...", "requestId": "..." }`.
- `GET /api/v1/openapi.json` → Especificación JSON parseada desde `openapi.yaml` (`3.0.3`).
- `GET /api/v1/docs/` → Swagger UI interactivo.

### Contrato para Codex (`backend/src/modules/recommendations/recommendations.contract.ts`)
Codex puede implementar el proveedor Gemini y el minimizador PII consumiendo directamente:
- `AI_INPUT_CONSTRAINTS` (`minLength: 10`, `maxLength: 1000`, `maxTimeoutMs: 15000`).
- `recommendationInputSchema` (`{ description }` estricto) y `recommendationOutputSchema` (`{ categoryId: ObjectId | null, explanation, needsClarification }` estricto).
- Interfaces: `ActiveCategorySummary`, `RecommendationInput`, `RecommendationOutput`, `RecommendationContext`, `RecommendationFallbackReason`, `PiiMinimizer`, `RecommendationProvider`, `RecommendationService`.
- Helpers listos y probados al 100%: `createManualFallbackResult(reason)` y `validateRecommendationOutput(raw, activeCategoryIds)`.

## Dependencias

- `@fixgo/backend` instalado con `npm install` (`package-lock.json` generado, 0 vulnerabilidades reportadas por `npm`).
- Versiones clave fijadas: `express@^5.3.0`, `mongoose@^9.13.1`, `zod@^4.6.7`, `typescript@^5.8.3`, `vitest@^5.1.2`, `supertest@^7.3.2`, `pino@^10.4.0`, `helmet@^8.3.0`, `cors@^2.8.6`, `cookie-parser@^1.4.7`, `express-rate-limit@^8.7.5`, `swagger-ui-express@^5.0.1`.
- Pendientes de instalar en Etapa 2 cuando corresponda: `jsonwebtoken`, `bcrypt` (o `bcryptjs`), `@types/jsonwebtoken` (y `@google/genai` o cliente HTTP cuando Codex integre Gemini).

## Comandos ejecutados y resultados reales

1. `npm install`:
   - Resultado: `added 294 packages, and audited 296 packages in 31s`, `found 0 vulnerabilities`.
2. `npm test` (fase RED antes de crear `backend/src/`):
   - Resultado: salida código 1 esperada (`Test Files 4 failed (4)` por módulos inexistentes).
3. `npm run typecheck`:
   - Resultado: código 0 (`tsc --noEmit` sin errores).
4. `npm run lint`:
   - Resultado: código 0 (`eslint .` sin errores ni advertencias).
5. `npm run format:check`:
   - Resultado: código 0 (`All matched files use Prettier code style!`).
6. `npm run test:coverage`:
   - Resultado: código 0 — **4 archivos de prueba aprobados, 27/27 tests PASS**.
   - Cobertura v8 (`src/**/*.ts` excluyendo `server.ts`): **82.99% Stmts | 75.96% Branch | 85.71% Funcs | 82.99% Lines**. (`database.ts` permanece en 0% por ausencia de MongoDB vivo; `recommendations.contract.ts`, `AppError.ts`, `requestId.ts`, `health.routes.ts`, `app.ts` al 100% de líneas/sentencias).
7. `npm run build`:
   - Resultado: código 0 (`tsc -p tsconfig.build.json` compilado en `backend/dist/`).
8. `docker compose config -q`:
   - Resultado: código 0 (sintaxis YAML y definición de servicio `mongodb` válidas).

## Bloqueos y discrepancias detectadas

1. **Bloqueo Git (requiere acción/autorización del PO)**:
   - El repositorio en `C:/Users/Aprendiz/Documents/FixGo` tiene los 17 archivos de Sprint 1 en staging sobre `main` pero **ningún commit creado todavía** (`fatal: your current branch 'main' does not have any commits yet`).
   - Tampoco existen las ramas `develop` ni `sprint2/backend`, ni un worktree independiente para Codex.
   - Sin commit base + ramas integradas, Codex no debe editar simultáneamente sobre el mismo directorio de trabajo.
2. **Bloqueo MongoDB local / Docker Desktop**:
   - Docker Desktop daemon está detenido (`failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`) y no existe `mongod` nativo instalado.
   - La conexión real a MongoDB (`connectDatabase` / `checkDatabaseHealth` contra instancia viva) queda pendiente de iniciar Docker Desktop y ejecutar `docker compose up -d`.
3. **Discrepancias menores entre documentos Sprint 1 (informativo)**:
   - `AGENTS.md` menciona ramas `feature/PB-XX`, mientras el Master Prompt v2.0 asigna `sprint2/backend` -> `develop` -> `main`.
   - El SRS menciona `experience` en `technician_profiles`, mientras TRD y `openapi.yaml` especifican `experienceYears` y `bio` (se adoptará `experienceYears` + `bio` según `openapi.yaml` y TRD en Etapa 3).
   - `openapi.yaml` define arrays directos en listados paginados (`GET /technicians`, `GET /requests`, etc.) sin objeto envolvente `{ data, meta }`.

## Próxima acción para Codex

1. Esperar a que el PO autorice el commit inicial de Sprint 1 en `main`, la creación de `develop` y `sprint2/backend` (con el commit de Etapa 1 integrado en `develop`), y habilite un worktree independiente para Codex (por ejemplo `git worktree add ../FixGo-codex -b sprint2/ai-qa develop`).
2. Una vez sincronizado sobre `develop`, implementar el módulo de recomendaciones IA (`backend/src/modules/recommendations/`) respetando estrictamente `backend/src/modules/recommendations/recommendations.contract.ts`:
   - Minimizador de PII (`PiiMinimizer`) que filtre correos, teléfonos y direcciones detectables antes de invocar Gemini.
   - Proveedor Gemini (`RecommendationProvider`) solo en servidor con `AbortSignal` y tope de 15 s (`AI_TIMEOUT_MS`).
   - Servicio (`RecommendationService`) que valide la respuesta contra categorías activas usando `validateRecommendationOutput` y devuelva `createManualFallbackResult(...)` ante cualquier fallo o timeout.
   - Pruebas unitarias con stub/doble del proveedor Gemini (sin requerir clave real en CI/local).
