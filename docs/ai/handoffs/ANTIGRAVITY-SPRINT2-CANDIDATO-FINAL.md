# Handoff Sprint 2 — Candidato Final para Auditoría Independiente (Antigravity)

- **Rama**: `sprint2/backend`
- **Worktree**: `CODEX-02-entrega/worktrees/backend`
- **Base previa del candidato**: `871eb82` (sincronizada con `develop@7e7ebe0`)
- **Alcance**: Continuidad temporal de desarrollo, QA e integración en rama `sprint2/backend` sin llamadas reales a Gemini, sin merge a `develop`/`main`, sin push remoto y sin iniciar Sprint 3. Se conservaron intactos `gemini.provider.ts`, `recommendations.service.ts`, `recommendations.contract.ts`, `recommendations.test.ts` y la copia local del checkout principal (`main`).

---

## 1. Hallazgos de `CODEX_PAUSE.md` y requisitos resueltos

| Punto / Req | Resolución implementada | Archivos clave |
|---|---|---|
| **RF-008 · DIVIPOLA municipal** | Generado catálogo estático oficial DANE DIVIPOLA (`1.122` municipios, `33` departamentos; fuente Datos Abiertos Colombia `gdxc-w37w`). `isValidMunicipalityCode` valida pertenencia al `Set` oficial, rechazando `11999`, `05000` y pares departamento/municipio incompatibles. | `backend/src/config/divipola.data.ts`, `backend/src/config/divipola.ts`, `backend/tests/unit/divipola.test.ts` |
| **RF-021 / SEC-07 · Fencing ADMIN** | Agregado `fencingToken` monotónico en `SystemLockModel` y `assertOwnership()` en `MongoLockContext`; agregado campo interno `adminFenceToken` (`select: false`) en `UserModel`. `setUserActiveAdmin` marca `ADMIN` activos con el token actual y exige `{ active: true, adminFenceToken }` dentro de `findOneAndUpdate`, impidiendo desactivar al último `ADMIN` aunque venza el lease antes de escribir o entre el chequeo y la escritura. | `backend/src/models/systemLock.model.ts`, `backend/src/models/user.model.ts`, `backend/src/services/admin.service.ts`, `backend/tests/integration/admin-concurrency.test.ts` |
| **RNF-012 / OAS-15 · OpenAPI UTF-8 y 413** | Restaurado `openapi.yaml` desde `develop@7e7ebe0` en UTF-8 limpio (`0` mojibake) e insertada la respuesta `'413'` (`#/components/schemas/Error`) en las 13 operaciones con `requestBody`. Verificadas por HTTP las 29 operaciones OpenAPI y conformidad de esquema. | `openapi.yaml`, `backend/tests/integration/openapi-contract.test.ts` |
| **GEMINI_ENABLED=false y modo manual** | Añadida variable `GEMINI_ENABLED` en `env.ts` y `.env.example` (`false` por defecto sin clave o cuando se fija `GEMINI_ENABLED=false`). `recommendations.routes.ts` omite el proveedor cuando `GEMINI_ENABLED=false`, permitiendo operar por selección manual sin `GEMINI_API_KEY` mientras se conserva intacto `gemini.provider.ts` para futura activación. | `backend/src/config/env.ts`, `backend/src/modules/recommendations/recommendations.routes.ts`, `.env.example`, `backend/tests/unit/env.test.ts` |
| **Aceptación independiente Codex** | Incorporada `sprint2-acceptance.test.ts` desde `8fa30fe` y ejecutada con `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1` junto a pruebas específicas de lease vencido y reconexión MongoDB. | `backend/tests/integration/sprint2-acceptance.test.ts`, `backend/tests/integration/admin-concurrency.test.ts` |

---

## 2. Evidencia de verificación (MongoDB `mongo:7` efímero en `127.0.0.1:27019`)

Variables de prueba: `FIXGO_TEST_MONGODB_URI=mongodb://127.0.0.1:27019/fixgo_test_0123456789abcdef0123456789abcdef`, `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1`.

1. `npx --yes swagger-cli validate openapi.yaml` -> válido (`openapi.yaml is valid`).
2. `npm ci --offline --no-audit --no-fund` -> exit `0` (`342` paquetes en `8s`).
3. `npm run lint` -> exit `0`.
4. `npm run typecheck` -> exit `0`.
5. `npm run build` -> exit `0`.
6. `npm run test:coverage`:
   - **Test Files**: `17 passed (17)`
   - **Tests**: `109 passed (109)` (incluye `6` de `sprint2-acceptance.test.ts`, `7` de `admin-concurrency.test.ts`, `2` de `openapi-contract.test.ts` cubriendo las 29 operaciones OpenAPI, `15` de `recommendations.test.ts`, `14` de `recommendations.service.test.ts`)
   - **Duración**: `50.10s`
   - **Cobertura (`v8`, `All files`)**: Statements `86.65%` | Branches `80.97%` | Functions `95.58%` | Lines `86.61%`
7. **Revisión de seguridad (`git grep`)**: `NO_SECRETS_FOUND`, `.env` ignorado, `passwordHash` y `adminFenceToken` excluidos de proyecciones/DTOs, cookies `Secure`/`HttpOnly`/`SameSite=Lax` verificadas en modo producción y Swagger desactivado por defecto en producción (`SEC-05`).

---

## 3. Matriz de trazabilidad y estado real de pendientes

Actualizada [TRACEABILITY_MATRIX.md](../../qa/TRACEABILITY_MATRIX.md) (54 requisitos):
- **45 `IMPLEMENTADO Y VERIFICADO`** (suben a verificado `RF-008`, `RF-021` y `RNF-012`).
- **5 `PARCIAL`**: `RF-011` (piloto Gemini real pendiente de clave nueva y autorización), `RF-012` y `RN-011` (UI en Sprint 3), `RNF-002` (HTTPS real en Sprint 4), `RNF-013` (documentación operativa/privacidad de titulares/proveedor).
- **3 `PENDIENTE`**: `RNF-006` (Sprint 3), `RNF-007` (Sprint 4), `RNF-010` (Sprint 3/4).
- **1 `BLOQUEADO`**: `RNF-005` (`SEC-08`: revocación de la clave anterior y aprovisionamiento de nueva clave privada en entorno controlado por el propietario).

---

## 4. Siguiente paso para auditoría independiente de Codex

1. Auditar este commit candidato en `sprint2/backend` (con `sprint2-acceptance.test.ts` y verificación de las 29 operaciones).
2. Tras aprobación y autorización explícita del propietario, integrar hacia `develop`.
