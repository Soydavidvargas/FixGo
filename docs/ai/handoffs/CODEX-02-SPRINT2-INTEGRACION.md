# Handoff CODEX-02 de integración del Sprint 2

27 de noviembre de 2026 · PB-06, PB-10 y PB-11 · Continuación de [preflight](CODEX-02-SPRINT2-PREFLIGHT.md).

## Git y resguardo

| Commit | Rama de origen | Contenido comprobado |
| --- | --- | --- |
| `664b3dc` | `main` | Commit raíz de Sprint 1 con los 17 blobs del índice original. La raíz Git es `C:/Users/Aprendiz/Documents/FixGo`. Los hashes de SRS, TRD, DESIGN y OpenAPI coincidieron con el preflight. |
| `1e477bc` | `sprint2/backend` | Infraestructura, pruebas y handoff de Etapa 1 de Antigravity. Se cotejaron los 29 archivos con el handoff, se verificaron desde un worktree separado y se incorporaron por fast-forward a `develop`. |
| `3a3470f` | `sprint2/qa-ai` | Parche documental de nueve archivos. `git apply --check --whitespace=error` pasó sobre la base ya integrada y precedió a la aplicación. |
| `133ad0f` | `sprint2/qa-ai` | La salida contradictoria se convierte en selección manual. Las dos regresiones fallaron antes del cambio y pasaron después. |
| `4d015ff` | `sprint2/qa-ai` | Prueba con MongoDB real, guardas de URI de pruebas y verificación de persistencia. |
| `b86bf5f` | `sprint2/qa-ai` | Adaptador servidor `@google/genai` 3.6.1, servicio de recomendación, minimización, timeout, salida segura y regresiones con dobles. |

El resguardo previo contiene el índice y parche de Sprint 1, copias byte a byte y SHA-256 de la entrega, el informe ECC de Antigravity y el parche de QA. Está en `CODEX-02-entrega/resguardo-integracion` en el checkout original. Se preservaron los archivos sin seguimiento de Antigravity y `.agents`. Los worktrees independientes quedaron en `CODEX-02-entrega/worktrees/backend` y `CODEX-02-entrega/worktrees/qa-ai`. El checkout original conserva `main` y su historial de Sprint 1. La incorporación se realiza localmente en `develop`.

Se revisaron rutas del índice, firmas de credenciales, `.env.example`, URLs resueltas del lockfile, texto y metadatos de PDF. No aparecieron firmas de secretos ni archivos `.env` reales o `node_modules` versionados. El adjunto C2PA del SRS es metadato de procedencia y conservó el hash original. El commit inicial retiene cuatro espacios finales preexistentes en las dos copias de DESIGN.md. El diff posterior a Sprint 1 pasó la revisión de whitespace.

## Verificación ejecutada

| Comprobación | Resultado |
| --- | --- |
| `npm ci --offline --no-audit --no-fund` | Pasó en ambos worktrees con el permiso de ejecución requerido para el enlace del workspace en Windows. La instalación del lockfile final añadió 331 paquetes y el hash del lockfile coincidió antes y después. Se usó el caché npm existente. |
| `npm run lint`, `npm run typecheck`, `npm run build` | Código 0 en backend y en la revisión final de QA. |
| `npm run test:coverage` | Backend de Antigravity, 27/27. QA, **44/44** en 7 archivos con MongoDB real y proveedor simulado. 91,50% sentencias, 84,37% ramas, 95,55% funciones y 91,79% líneas. La configuración de cobertura excluye el arranque y las declaraciones. |
| Persistencia real | MongoDB 7.0.48 en contenedor propio, puerto aleatorio de loopback y base UUID sin volumen compartido. Supertest verificó salud 200, desconexión 500 y salud 200 tras recrear la aplicación. El documento sintético sobrevivió. Dos procesos Node independientes también verificaron salud, escritura y lectura del mismo documento. Se cerró el contenedor efímero propio al terminar. |
| `docker compose config -q` | Código 0. La prueba usó un contenedor aislado, independiente de la configuración Compose de desarrollo. |
| `npm audit --offline --json` y revisión de lockfile | Cero coincidencias en modo offline. Se añadieron 37 entradas y no se cambiaron versiones previamente resueltas. npm avisó de la deprecación transitiva de `node-domexception`. Queda pendiente verificar avisos actualizados. |
| OpenAPI | `git diff --exit-code main -- openapi.yaml` dio código 0. La salida ambigua cumple `AIResult` con ID nulo y selección manual. La validación de las rutas de negocio queda ligada a su implementación. |

**EPERM resuelto.** En el sandbox la instalación anterior falló al crear el enlace `node_modules/@fixgo/backend`. En los worktrees nuevos, `npm ci` con permiso puntual creó la instalación desde el lockfile. No se modificaron protecciones de Windows ni dependencias del checkout original.

La prueba de persistencia se incluye en la suite cuando `FIXGO_TEST_MONGODB_URI` señala `mongodb://127.0.0.1:<puerto-no-27017>/fixgo_test_<32-hex>`. La prueba valida la URI y solo escribe su propio documento sintético. Al ejecutarla, asignar una base nueva de un contenedor propio.

## Continuación y responsables

- **PB-07 y PB-08, Antigravity.** Integrar la sesión revocable, la guarda de cliente activo y la consulta de categorías activas. La entrega actual monta salud y documentación.
- **PB-10, CODEX-02.** Una vez presentes esas dependencias, montar `POST /api/v1/recommendations` usando el proveedor configurado por `GEMINI_API_KEY` y `GEMINI_MODEL`, el servicio y un contexto de catálogo activo. Medir el presupuesto restante desde el inicio de la operación, incluido el acceso al catálogo, antes de pasarlo al servicio. Aplicar rate limit local y añadir la prueba HTTP conforme a OpenAPI. [Documentación del SDK oficial](https://ai.google.dev/gemini-api/docs/libraries).
- **Prueba real Gemini.** Pendiente de autorización para consumo y confirmación de modelo, cuota y tratamiento de datos del proyecto. Todas las pruebas actuales del proveedor usan dobles y fixtures sintéticos. [Cuotas de Gemini API](https://ai.google.dev/gemini-api/docs/rate-limits) · [Facturación y condiciones de cuenta](https://ai.google.dev/gemini-api/docs/billing).
- **PB-09 y PB-11.** Verificar transiciones, historial y privacidad al incorporar las rutas de negocio. Los hallazgos de logs, Origin y configuración Compose de desarrollo del [informe inicial](../../qa/SECURITY_AUDIT_REPORT.md) requieren revisión coordinada. SEC-03 quedó corregido en el módulo. El catálogo real, la autorización, la API completa y la aceptación del Sprint 2 siguen pendientes.
