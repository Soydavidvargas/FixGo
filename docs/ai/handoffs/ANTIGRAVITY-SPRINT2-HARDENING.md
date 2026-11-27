# Handoff Sprint 2 — Hardening y Correcciones Finales (Antigravity -> Codex / PO)

- **Rama**: `sprint2/backend`
- **Worktree**: `CODEX-02-entrega/worktrees/backend`
- **Base sincronizada**: `develop` (`7e7ebe0`, `--ff-only`)
- **Alcance**: Correcciones funcionales, de seguridad y de contrato OpenAPI en backend. Sin cambios en `backend/src/modules/recommendations/`, sin merge a `develop`/`main`, sin push remoto y sin iniciar Sprint 3.

---

## 1. Defectos y hallazgos resueltos

| ID / Req | Descripción del problema | Solución implementada | Archivos |
|---|---|---|---|
| **SEC-07 / RF-021** | Condición de carrera en `PATCH /api/v1/admin/users/:id/active` permitía desactivar concurrentemente a todos los `ADMIN` activos. | Serialización distribuida con lease atómico en colección `system_locks` (`withMongoLock('admin_active_invariant', ...)` con TTL de seguridad de 5000 ms y reintento ante clave duplicada) + actualización condicional con `findOneAndUpdate`. | `backend/src/models/systemLock.model.ts`, `backend/src/services/admin.service.ts` |
| **OAS-15 / RNF-012** | Discrepancia entre límite HTTP de 32 KB (`413 PAYLOAD_TOO_LARGE`) y `openapi.yaml` sin respuestas `413`. | Normalización explícita en `BodyParserError` (`err.status === 413 \|\| err.statusCode === 413 \|\| err.type === 'entity.too.large'`) devolviendo `#/components/schemas/Error` sin filtrar detalles internos, y declaración de respuesta `'413'` en las 13 operaciones con `requestBody`. | `backend/src/middlewares/errorHandler.ts`, `openapi.yaml` |
| **SEC-05** | Swagger UI / `openapi.json` quedaban expuestos en `production`. | Variable `ENABLE_SWAGGER` en `env.ts` (por defecto `true` en `development`/`test` y `false` en `production`); montaje condicionado por `options.env.ENABLE_SWAGGER`. | `backend/src/config/env.ts`, `backend/src/app.ts`, `backend/tests/unit/env.test.ts` |
| **SEC-09** | Verificación explícita de que reseñas públicas no expongan `requestId` ni `clientId`. | Confirmado filtrado en `toReviewDto(doc, false)` y agregada aserción explícita de `requestId === undefined` en `GET /api/v1/technicians/:id/reviews`. | `backend/tests/integration/requests-reviews-admin.test.ts` |
| **RF-008** | Códigos DIVIPOLA ficticios terminados en `000`. | Rechazo de códigos terminados en `000` (`!code.endsWith('000')`) además de validar prefijo departamental DANE de 2 dígitos. | `backend/src/config/divipola.ts`, `backend/tests/unit/divipola.test.ts` |

### Evaluación de topología MongoDB para `SEC-07`

- **Transacciones multidocumento (`withTransaction`)**: requieren Replica Set; fallan en instancia standalone `mongo:7` como la definida en `docker-compose.yml` y usada en pruebas locales.
- **Mutex en memoria del proceso Node**: solo serializa dentro de una única instancia y falla con múltiples workers o réplicas.
- **Lease CAS en `system_locks` (`withMongoLock`)**: usa operaciones atómicas de un solo documento sobre MongoDB, por lo que funciona de forma idéntica en `mongo:7` standalone y en MongoDB Atlas / Replica Set sin cambiar la infraestructura aprobada.

---

## 2. Inventario de archivos modificados y añadidos

Modificados respecto a `7e7ebe0`:
- `backend/src/app.ts`
- `backend/src/config/divipola.ts`
- `backend/src/config/env.ts`
- `backend/src/middlewares/errorHandler.ts`
- `backend/src/services/admin.service.ts`
- `backend/tests/integration/requests-reviews-admin.test.ts`
- `backend/tests/unit/divipola.test.ts`
- `backend/tests/unit/env.test.ts`
- `openapi.yaml`

Nuevos:
- `backend/src/models/systemLock.model.ts`
- `backend/tests/integration/admin-concurrency.test.ts`
- `docs/ai/handoffs/ANTIGRAVITY-SPRINT2-HARDENING.md`

---

## 3. Verificación ejecutada (post-cambios, con MongoDB `mongo:7` aislado)

Comandos ejecutados tras el último cambio de código y contrato:

1. `npx --yes swagger-cli validate openapi.yaml` -> válido (`openapi.yaml is valid`).
2. `npm ci --offline --no-audit --no-fund` -> instalado limpio sin `EPERM` (342 paquetes).
3. `npm run lint` -> exit code `0`.
4. `npm run typecheck` -> exit code `0` (`tsc --noEmit`).
5. `npm run build` -> exit code `0` (`tsc -p tsconfig.build.json`).
6. `npm run test:coverage` (contra contenedor temporal `mongo:7` en `127.0.0.1:27019`, luego eliminado):
   - **Test Files**: `15 passed (15)`
   - **Tests**: `97 passed (97)` (incluye las 15 pruebas de `recommendations.test.ts`, 14 de `recommendations.service.test.ts` y 4 pruebas nuevas en `admin-concurrency.test.ts`)
   - **Duración**: `48.16s`
   - **Cobertura (`v8`)**:
     - Statements: `87.05%`
     - Branches: `81.29%`
     - Functions: `95.00%`
     - Lines: `87.12%`
7. `git diff develop -- backend/src/modules/recommendations/` -> vacío (módulo Gemini de Codex intacto).

---

## 4. Pendientes y bloqueos fuera del alcance backend actual

- **SEC-08 / RNF-005 / RF-011**: El propietario del proyecto debe revocar la API key expuesta anteriormente en la raíz y aprovisionar una clave Gemini activa con cuota para piloto real en entorno controlado.
- **RF-008 (carga completa pre-producción)**: Según TRD §04, la carga del catálogo completo DANE (~1.122 municipios) permanece pendiente como paso de datos pre-producción; el backend ya valida formato, departamento DANE y rechaza terminación `000`.
- **RNF-002, RNF-013, RNF-006, RNF-007, RNF-010**: Corresponden al frontend (Sprint 3), recorridos E2E completos y operación de despliegue (Sprint 4 / PO).

---

## 5. Siguiente paso sugerido

1. Codex revisa este commit en `sprint2/backend` y ejecuta su auditoría QA de cierre antes de cualquier integración autorizada hacia `develop`.
