# Handoff CODEX-02 de continuación QA e IA

27 de noviembre de 2026 · Sprint 2 · `sprint2/qa-ai` · Base `c34b8a0` · Sin integración de ramas en esta entrega.

## Entrega

- **`ff6d18c`**. Seis regresiones nuevas. Cubren redacción de direcciones con letra de vía separada, fallback al quedar sin descripción utilizable, presupuesto ya agotado, presupuesto restante de 450 ms, un solo intento del SDK y rechazo de campos de rol en la respuesta del proveedor. La regresión de dirección falló con el minimizador anterior y pasó tras la corrección.
- **Pruebas HTTP preparadas**. Trece escenarios con criterios, fixtures y trazabilidad para cliente activo e inactivo, otros roles, escalamiento, revocación, catálogo, confirmación, timeout y manejo seguro. La ejecución requiere PB-07 y PB-08. [Casos del endpoint](../../qa/RECOMMENDATIONS_ENDPOINT_CASES.md).
- **Piloto Gemini preparado**. `gemini-3.1-flash-lite` propuesto para `@google/genai` 3.6.1, con guía de operación segura y precios publicados. La cuota concreta del proyecto requiere verificación por su responsable. `.env.example` ya contiene las variables y cualquier ajuste se coordina con Antigravity. [Preparación Gemini](../../qa/GEMINI_LIVE_PREPARATION.md).

## Evidencia de verificación

| Comando o alcance | Resultado |
| --- | --- |
| `npm ci --offline --no-audit --no-fund` con el caché existente | Código 0, 331 paquetes. El lockfile conservó su hash. |
| `npm run lint`, `npm run typecheck`, `npm run build` | Código 0 en los tres. |
| `npm run test:unit` | 39/39 unitarias. Los relojes simulados verificaron el tope de 15 s, la cancelación y la alternativa manual. |
| `npm run test:integration` | 11/11, incluida persistencia en MongoDB local dentro de un contenedor propio de loopback y base de pruebas única. Se retiró ese contenedor tras la sesión. |
| `npm run test:coverage` | **50/50** en siete archivos. V8 reportó 91,79% líneas, 85,15% ramas, 92,00% sentencias y 95,55% funciones. Se aplicaron las exclusiones existentes de arranque y declaraciones. |
| Prueba de seguridad focalizada con Vitest y Supertest | 8/8 seleccionadas en cuatro archivos. Incluyó privacidad, salida de Gemini, Origin y errores. PowerShell ejecutó Vitest directamente para conservar la expresión de selección que `npm.cmd` interpretaba como tubería. |
| `swagger-cli validate openapi.yaml` | Válido como documento OpenAPI. Se ejecutó CLI 4.0.4 de forma puntual, sin añadirla al workspace. La conformidad HTTP del endpoint está pendiente de su montaje. |
| `git diff --check` y alcance | Cambios limitados a código y pruebas de recomendaciones y documentos de QA. `.env.example`, OpenAPI, manifests y lockfile conservan el contenido de la base. |

## Dependencias pendientes

Al cierre, `sprint2/backend` apuntaba a `c34b8a0` y tenía cambios locales de PB-07 en curso. El borrador contiene `createAuthMiddleware(jwtSecret)`, `requireRole('CLIENT')`, `req.auth.userId` y `createAiRateLimiter`. La entrega confirmada de PB-07, el lector de categorías activas y el montaje siguen pendientes.

- **Antigravity**. Entregar autenticación, revocación, catálogo activo y punto de montaje. Acordar el acceso al usuario validado, la comprobación del ID activo al finalizar y el nombre de la variable de pruebas MongoDB.
- **CODEX-02**. Montar `POST /api/v1/recommendations` cuando se entreguen esas dependencias y ejecutar REC-01 a REC-13 con los middlewares reales. La confirmación visual queda para Sprint 3.
- **Responsable del proyecto**. Autorizar expresamente el piloto real y verificar modelo, facturación, RPM, TPM y RPD en AI Studio. La evidencia actual se obtuvo con dobles, sin tráfico a Gemini ni cargos.
