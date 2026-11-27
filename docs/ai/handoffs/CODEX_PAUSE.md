# Handoff de pausa de FixGo

27 de noviembre de 2026 · Sprint 2 abierto · Desarrollo pausado por límite de cuota.

## Git y trabajo completado

| Rama | Commit | Estado al iniciar la pausa |
| --- | --- | --- |
| `main` | `664b3dc` | Base original. El checkout principal tiene cambios locales en `.env.example` y archivos sin seguimiento, incluidos `.agents/`, `backend/` y los entregables. Preservarlos. |
| `develop` | `7e7ebe0` | Última integración verificada. Incluye el backend PB-07–PB-09 y `534b4fc`, que monta el endpoint protegido de recomendaciones. |
| `sprint2/backend` | `871eb82` | Worktree limpio. Candidato de Antigravity revisado y pendiente de correcciones antes de integrar. |
| `sprint2/qa-ai` | `bbd3267` | Informes y matriz de aceptación. `8fa30fe` añade las pruebas independientes. Worktree limpio antes de escribir este handoff. |

La base verificó las 29 operaciones OpenAPI, 95 pruebas aprobadas y 3 reservadas para el candidato. Cobertura de líneas 87,00 % y ramas 80,42 %. En `871eb82` pasaron 102 de 103 pruebas, incluida la respuesta HTTP 413 y la concurrencia ordinaria con reconexión a MongoDB. Cobertura de líneas 87,23 % y ramas 81,51 %. `npm ci`, lint, typecheck y build habían pasado en ambas revisiones. [Evidencia y responsables](../../qa/SPRINT2_ACCEPTANCE_REVIEW.md).

## Pendientes y archivos afectados

| Punto | Defecto o dependencia | Archivos |
| --- | --- | --- |
| RF-021 / SEC-07 | Si vence el lease mientras se ejecuta la mutación, la escritura puede continuar sin proteger el invariante del último ADMIN. | `backend/src/models/systemLock.model.ts`, `backend/src/services/admin.service.ts` |
| RF-008 | La búsqueda acepta un municipio inexistente con prefijo departamental válido. El caso `11/11999` devolvió 200 donde se esperaba 400. | `backend/src/config/divipola.ts`, `backend/src/validators/profile.validators.ts` |
| RNF-012 / OAS-15 | El candidato declara 413 en 13 operaciones con cuerpo JSON, pero tiene 45 líneas con texto español mal codificado. El contrato de develop sigue sin declarar 413. | `openapi.yaml`, `backend/src/middlewares/errorHandler.ts` |
| RNF-005 / RF-011 / SEC-08 | Revocación de la clave expuesta y reemplazo sin confirmar. El propietario instala la clave nueva en el backend privado. El piloto real sigue aplazado por decisión del usuario. | Configuración privada del backend y `backend/src/modules/recommendations/` |

## Reanudación para Antigravity

1. Tras la reanudación autorizada, trabajar en el worktree `CODEX-02-entrega/worktrees/backend`, rama `sprint2/backend`, partiendo de `871eb82`. Comprobar primero `git status --short --branch` y conservar las copias locales del checkout principal.
2. Proteger el invariante del último ADMIN también si el lease vence antes de la escritura. Completar la validación municipal contra el padrón DIVIPOLA acordado. Restaurar los textos UTF-8 de `openapi.yaml` conservando las 13 declaraciones 413 y el esquema `Error`.
3. En una copia aislada del candidato, incorporar `backend/tests/integration/sprint2-acceptance.test.ts` desde `8fa30fe`. Con MongoDB propio y efímero, configurar `FIXGO_TEST_MONGODB_URI` como `mongodb://127.0.0.1:<puerto-no-27017>/fixgo_test_<32-hex>` y `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1`. Ejecutar `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` y `npm run test:coverage`. Validar el documento OpenAPI y repetir el chequeo HTTP de las 29 operaciones.
4. Entregar el nuevo commit, la evidencia y los resultados del caso de lease vencido, último ADMIN y sesiones tras reconectar, municipio inexistente y límite UTF-8 de 32.768/32.769 bytes. La integración a `develop` requiere revisión independiente aprobada y autorización vigente. El piloto Gemini requiere confirmación del propietario y autorización vigente de ejecución y cuota o cargo.

## Criterios de aceptación

Todas las verificaciones automatizadas deben pasar en el candidato integrado, con persistencia MongoDB, autenticación, autorización y privacidad verificadas. OpenAPI debe conservar las 29 operaciones conformes y documentar 413 sin texto dañado. Debe persistir al menos un ADMIN activo aun cuando una operación exceda su lease. La búsqueda debe validar municipios conforme al alcance acordado. El endpoint de IA debe demostrar recomendación activa, confirmación, alternativa manual y el plazo de 15 s. Para cerrar se requiere confirmar la revocación de la clave expuesta, verificar el piloto real autorizado y resolver los requisitos obligatorios pendientes o bloqueados y los defectos críticos o altos. Los trabajos de interfaz y despliegue conservan sus sprints asignados. [Matriz vigente](../../qa/TRACEABILITY_MATRIX.md).
