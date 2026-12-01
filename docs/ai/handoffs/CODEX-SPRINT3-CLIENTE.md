# Sprint 3 · Entrega de integración cliente

La entrega pública se integró por avance rápido en `develop@dde440b`; sus 42 pruebas pasaron antes y después. Este módulo se preparó en `sprint3/frontend-integration` con las vistas `df94749` de Antigravity y conserva sus rutas y su diseño.

## Contrato para las vistas

- `frontend/src/app/clientRoutes.tsx` conecta el panel, perfil, historial paginado, nueva solicitud y detalle. Los contratos de formulario siguen en `client.contract.ts`. Los DTO y las validaciones que se envían al backend están en `requests.contract.ts`.
- `usePersonalProfile` expone lectura y guardado con `GET/PATCH /me`. El nombre guardado se recupera en la sesión. `useManualRequestOptions` ofrece categorías activas, servicios y técnicos compatibles con los filtros DIVIPOLA. El alta envía servicio, técnico, descripción y ubicación a `POST /requests`. La interfaz descarta selecciones que ya no pertenecen al catálogo cargado.
- `useRequestHistory` y `useClientRequest` exponen consultas, cancelación y reseña. La cancelación está disponible en `PENDING` o `ACCEPTED`. El backend aplica propiedad y permite una sola reseña de 1 a 5 tras `COMPLETED`. La vista presenta la reseña devuelta al guardarla y trata `REVIEW_ALREADY_EXISTS` como una reseña registrada. OpenAPI no ofrece consulta de reseña por solicitud.
- Las acciones exponen `busy`, `error` y resultado `ok`. Se bloquean envíos simultáneos del mismo formulario. La API de solicitudes no ofrece una clave de idempotencia. Ante un resultado incierto, consultar el historial antes de reenviar.

## Evidencia

E2E Chromium con el build real, Express y MongoDB efímero verificó acceso autenticado, selección manual sin Gemini, creación, detalle, cancelación y reseña persistente tras finalizar el servicio. La suite HTTP verificó propiedad, transiciones inválidas y reseña duplicada. Para reproducir el E2E, compilar ambos workspaces, usar una URI `FIXGO_TEST_MONGODB_URI` de loopback en puerto distinto de 27017 con base `fixgo_test_<32hex>` y ejecutar `node frontend/e2e/internal-flow.mjs`. Si Playwright está instalado fuera del proyecto, indicar `FIXGO_PLAYWRIGHT_MODULE`; si Chromium ya existe en otra ruta, indicar `FIXGO_CHROMIUM_EXECUTABLE`.
