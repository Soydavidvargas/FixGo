# Informe de Auditoría y Aceptación Final del Sprint 2

**Decisión del Product Owner, 1 de diciembre de 2026.** Sprint 2 aceptado condicionalmente en modo manual. Se autoriza el inicio del Sprint 3 desde `develop@3a2fdf4`. Gemini permanece deshabilitado. La confirmación de revocación de la clave expuesta y la autorización del piloto real quedan pendientes del Product Owner. [Preparación del Sprint 3](../ai/handoffs/CODEX-SPRINT3-FASE0.md).

## Verificación final de SEC-07 del 1 de diciembre de 2026

**Se recomienda la aceptación condicional del Sprint 2 para el backend en modo manual.** El candidato `a923701` y las pruebas independientes quedaron integrados en `develop@f6d6b7a`. Ese árbol coincide con el verificado en QA.

- Pasaron lint, typecheck, build y las 113 pruebas de 18 archivos en MongoDB aislado. Cobertura de líneas 87,44 %, ramas 82,61 %, funciones 95,58 % y sentencias 87,47 %.
- `SEC-07` y `RF-021` verificados. Pasaron las dos regresiones de escrituras obsoletas, la protección del último administrador activo, la reconexión de MongoDB y los controles de autorización y sesión. La revisión acotada no encontró otros defectos críticos o altos del backend abiertos.
- De los 54 requisitos, 45 se verificaron, 5 están parciales, 3 pendientes y 1 bloqueado. Gemini sigue deshabilitado. El Product Owner debe confirmar la revocación de la clave expuesta (`RNF-005` / `SEC-08`) y autorizar el piloto real después de configurar una clave privada y comprobar la cuota (`RF-011`).
- El frontend queda para Sprint 3. Rendimiento y despliegue quedan para Sprint 4. El frontend sigue pendiente de inicio.

## Dictamen independiente anterior a la corrección de SEC-07

**Cierre pendiente.** El candidato `8a79716` ya está integrado en `develop@65619aa` desde `92b0bd3`. Se conservaron los commits de QA y la prueba de aceptación coincide con `8fa30fe`.

- Pasaron `npm ci`, lint, typecheck, build y 109 pruebas de 17 archivos con MongoDB aislado. Cobertura de líneas 86,61 % y de ramas 80,97 %.
- Las 29 operaciones del contrato pasaron la suite. OpenAPI se leyó en UTF-8 estricto y las 13 rutas JSON devolvieron HTTP 413 con el esquema Error ante un cuerpo excesivo. DIVIPOLA rechazó códigos inexistentes e incompatibles. La selección manual devolvió HTTP 200 sin crear una solicitud ni intentar conexiones externas.
- La matriz tiene 44 requisitos verificados, 6 parciales, 3 pendientes y 1 bloqueado. `RF-021` queda parcial y `SEC-07` abierto con gravedad alta por revisión de código. El adaptador Gemini real sigue aplazado y la revocación de la clave expuesta sigue sin confirmar (`SEC-08`). Frontend queda para Sprint 3 y rendimiento y despliegue para Sprint 4.
- Corregir `SEC-07` y verificar la regresión antes de aceptar el backend como base del Sprint 3. No se inició el frontend.

## Informe provisional del 27 de noviembre de 2026

- **Fecha**: 27 de noviembre de 2026
- **Commit evaluado**: `8a79716` (`8a79716f6ecbf6e8be5fba3e18e203fa851dc44c`) en rama `sprint2/backend` (`CODEX-02-entrega/worktrees/backend`)
- **Base de comparación**: `develop@7e7ebe0` y pruebas independientes de Codex `sprint2/qa-ai@8fa30fe`
- **Rol evaluador**: Senior QA Engineer & Application Security Auditor (continuidad temporal sin Codex por límite de cuota; guías ECC `security-review` y `verification-loop`)
- **Dictamen**: **ACEPTACIÓN CONDICIONAL DEL SPRINT 2** (backend técnico y contrato OpenAPI aprobados sin defectos críticos ni altos; integración a `develop` pendiente de autorización explícita; integración real con Gemini **NO verificada** y sujeta a provisión/rotación de clave por el propietario).

---

## 1. Matriz de verificación de los 10 puntos críticos

| # | Control verificado | Evidencia observada sobre `8a79716` | Estado |
|---|---|---|---|
| 1 | **Condición de carrera `ADMIN` (incl. operaciones prolongadas)** | `SystemLockModel` emite `fencingToken` monotónico y `assertOwnership()`; `UserModel` agrega `adminFenceToken` (`select: false`); `setUserActiveAdmin` exige `{ active: true, adminFenceToken }` en `findOneAndUpdate`. Pruebas de concurrencia con 2/3 admins, lease vencido antes de `assertOwnership()` y relevo tras `assertOwnership()` rechazan operaciones obsoletas (`409 ADMIN_LOCK_EXPIRED`) y preservan 1 `ADMIN` + sesión válida tras reconectar MongoDB. | **PASS** |
| 2 | **Validación DIVIPOLA (municipios inexistentes y geografía)** | `divipola.data.ts` incluye los `1.122` municipios DANE (`33` departamentos). `GET /api/v1/technicians` acepta `11/11001` (`200`) y rechaza `11/11999`, `05/05000` y `05/11001` (`400 VALIDATION_ERROR`) en unidad y en `sprint2-acceptance.test.ts`. | **PASS** |
| 3 | **Codificación UTF-8 de `openapi.yaml`** | Validado `openapi.yaml` con script UTF-8 (`OPENAPI_UTF8_CLEAN`, `0` mojibake/caracteres de reemplazo) y `npx --yes swagger-cli validate openapi.yaml` válido. | **PASS** |
| 4 | **Respuestas HTTP `413`** | Límite de 32 KiB en bytes UTF-8 probado en `32.768`/`32.769` bytes (`413 PAYLOAD_TOO_LARGE` con esquema `Error` sin trazas internas); `'413'` declarado en las 13 operaciones con `requestBody` en `openapi.yaml`. | **PASS** |
| 5 | **Funcionamiento sin Gemini API** | `GEMINI_ENABLED` es `false` por defecto sin `GEMINI_API_KEY` o al fijarse `GEMINI_ENABLED=false`; `POST /api/v1/recommendations` responde `200` en modo manual (`categoryId: null`, `needsClarification: true`) sin crear solicitudes y conservando `gemini.provider.ts` intacto. | **PASS** |
| 6 | **Ausencia de llamadas externas con Gemini deshabilitado** | En `recommendations.routes.ts`, `createGeminiProvider` no se invoca si `GEMINI_ENABLED=false`. Sonda independiente sobre `backend/dist/app.js` interceptando `globalThis.fetch`, `http.request` y `https.request` con `GEMINI_API_KEY` sintética presente confirmó `externalCalls = 0` y respuesta `200` manual. | **PASS** |
| 7 | **Persistencia real en MongoDB** | Verificada contra contenedor `mongo:7` aislado (`127.0.0.1:27019`) con desconexión/reconexión en `mongodb.persistence.test.ts`, `sprint2-acceptance.test.ts` y `admin-concurrency.test.ts`. | **PASS** |
| 8 | **Cumplimiento de las 29 operaciones OpenAPI** | `openapi-contract.test.ts` validó los `29` endpoints/métodos HTTP declarados en `openapi.yaml` con respuestas exitosas conformes al esquema resuelto y `413` en las `13` rutas con cuerpo JSON. | **PASS** |
| 9 | **Conservación de cambios y pruebas de Codex** | `git diff 7e7ebe0..8a79716` es vacío en `gemini.provider.ts`, `recommendations.service.ts`, `recommendations.contract.ts`, `recommendations.test.ts`, `recommendations.service.test.ts`, `recommendations.contract.test.ts` y `gemini.provider.test.ts`. `sprint2-acceptance.test.ts` de `8fa30fe` conservada y aprobada con `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1`. | **PASS** |
| 10 | **Ausencia de secretos versionados e higiene** | Escaneo `git grep` sin secretos (`0` coincidencias), `.env`/`.env.*` ignorados por Git, `0` `console.log`/`eval`/`child_process` en `src/`, `npm audit --omit=dev --offline` con `0` vulnerabilidades. | **PASS** |

---

## 2. Resultados de ejecución independiente (`8a79716`)

Entorno aislado: `mongo:7` efímero en `127.0.0.1:27019`, `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1`, sin llamadas a Gemini API.

| Verificación | Resultado |
|---|---|
| `npx --yes swagger-cli validate openapi.yaml` + check UTF-8 | **PASS** (`openapi.yaml is valid`, `OPENAPI_UTF8_CLEAN`) |
| `npm ci --offline --no-audit --no-fund` | **PASS** (`342` paquetes en `8s`, exit `0`) |
| `npm run lint` | **PASS** (exit `0`) |
| `npm run typecheck` | **PASS** (`tsc --noEmit`, exit `0`) |
| `npm run build` | **PASS** (`tsc -p tsconfig.build.json`, exit `0`) |
| `npm run test:coverage` | **PASS** (**17 archivos / 17**, **109 pruebas / 109 aprobadas** en `46.92s`) |
| Cobertura `v8` (`All files`) | Stmts `86.65%` \| Branch `80.97%` \| Funcs `95.58%` \| Lines `86.61%` |
| Sonda de aislamiento externo (`GEMINI_ENABLED=false`) | **PASS** (`externalCalls=0` sobre `dist/app.js`) |
| `npm audit --omit=dev --offline` y `git grep` | **PASS** (`0` vulnerabilidades, `0` secretos) |

---

## 3. Hallazgos menores (sin bloqueo técnico de backend)

1. **UTF-8 BOM en archivo de pruebas copiado (Baja / Informativa)**: `backend/tests/integration/sprint2-acceptance.test.ts` en `8a79716` incluye un BOM UTF-8 inicial respecto a `8fa30fe`, sin diferencia funcional ni errores en Vitest o ESLint.
2. **Cobertura de ramas defensivas en `admin.service.ts` (Baja / Informativa)**: `admin.service.ts` registra `76.13%` líneas / `61.11%` ramas al incorporar rutas defensivas de reactivación y error tras pérdida de lock; el proyecto global supera el umbral del 80% en todas las métricas (`86.61%` líneas, `80.97%` ramas).

---

## 4. Trazabilidad de los 54 requisitos y separación de alcance

Según [TRACEABILITY_MATRIX.md](TRACEABILITY_MATRIX.md) (54 requisitos):
- **45 `IMPLEMENTADO Y VERIFICADO`**: todo el alcance backend PB-06 a PB-11 y PB-17 (incluidos `RF-008`, `RF-021` y `RNF-012` cerrados en `8a79716`).
- **0 defectos críticos o altos abiertos en el backend**.
- **Dependencias externas del propietario (no verificadas en este sprint)**:
  - **`RNF-005` (`BLOQUEADO`) / `SEC-08`**: revocación confirmada de la clave expuesta previa y provisión privada de una nueva clave Gemini con cuota.
  - **`RF-011` (`PARCIAL`)**: integración real con el API de Gemini **NO declarada verificada**; piloto real aplazado hasta contar con clave privada activa y autorización explícita.
  - **`RNF-013` (`PARCIAL`)**: revisión operativa/legal de tratamiento, retención y atención de derechos.
- **Requisitos de futuros sprints (fuera del alcance del Sprint 2)**:
  - **Sprint 3 (Frontend)**: `RF-012` (selección manual en UI), `RN-011` (confirmación visual), `RNF-006` (`360 px` responsive).
  - **Sprint 3–4 (UI / Operación / QA)**: `RNF-010` (WCAG 2.2 AA), `RNF-002` (HTTPS/TLS en despliegue real), `RNF-007` (carga `p95 < 2 s` con 20 usuarios concurrentes).

---

## 5. Cierre condicional ejecutado en `develop`

Integración autorizada por el Product Owner ejecutada localmente en `develop` (preservando `sprint2/qa-ai@bbd3267` —incluida `sprint2-acceptance.test.ts` de `8fa30fe` y `CODEX_PAUSE.md`— junto a `sprint2/backend@8a79716` / `5f381ed`), sin push remoto, sin merge hacia `main` y sin iniciar el Sprint 3:

1. **Estado operativo de IA**: `GEMINI_ENABLED=false` y funcionamiento completo mediante selección manual hasta disponer de clave privada válida y cuota autorizada (`RF-011`).
2. **Pendiente de seguridad operativa (`SEC-08` / `RNF-005`)**: la revocación de la clave anterior permanece registrada como **pendiente** hasta confirmación explícita del propietario.
3. **Traslado de alcance**:
   - **Sprint 3 (Frontend)**: `PB-12..PB-17`, `RF-012`, `RN-011`, `RNF-006` y base accesible UI (`RNF-010`).
   - **Sprint 4 (Rendimiento, despliegue y seguridad operativa)**: `PB-18..PB-20`, `RNF-002`, `RNF-007`, `RNF-010` (WCAG 2.2 AA) y `RNF-013`.
4. Referencias de cierre: [README.md](../../README.md) · [BACKLOG.md](../BACKLOG.md) · [TRACEABILITY_MATRIX.md](TRACEABILITY_MATRIX.md) · [CODEX_PAUSE.md](../ai/handoffs/CODEX_PAUSE.md).
