# Sprint 3 · Autenticación y módulo público conectados

La rama `sprint3/frontend-integration` preserva `ee26d2d` y `42c823b`. La conexión funcional está en `b8fc813` y se sincronizó con `develop@2ad754d`, incluida la corrección de Antigravity `02e2934`. La sincronización conservó las vistas, sus estados de datos incompletos y el reintento de cierre de sesión. El perfil muestra el número de reseñas visibles cuando se han cargado, sin presentar un promedio ni un total general.

## Entrega

- `frontend/src/lib/apiClient.ts` centraliza `fetch`, `VITE_API_BASE_URL` (por defecto `/api/v1`), cookies con `credentials: 'include'`, abortos, JSON y errores HTTP. Para desarrollo, mantener el proxy de Vite y alinear el origen del navegador con `APP_ORIGIN`.
- `useAuthSession`, `auth.api.ts` y el montaje de la aplicación conectan registro de clientes y técnicos, login, logout y recuperación con `GET /me`. La sesión vive en memoria y en la cookie HttpOnly administrada por el backend. Un `401` protegido de la sesión vigente limpia el contexto, y la revalidación al volver a la pestaña detecta revocaciones. Las guardas direccionan por rol y el backend conserva la autorización.
- `catalog.api.ts`, los hooks y los contenedores de ruta conectan categorías y servicios activos, búsqueda por categoría, departamento y municipio, paginación de técnicos, perfil y reseñas públicas. Los códigos DIVIPOLA provienen del padrón de códigos ya usado por el backend. Donde no hay nombre local, la lista muestra el código. El perfil usa `id` y admite información profesional ausente. Las opiniones se muestran individualmente; el endpoint no tiene promedio ni total global.
- La portada ofrece selección manual sin enviar texto a Gemini. El catálogo muestra datos reales y contempla carga, error y vacío. Gemini permanece deshabilitado.

## Evidencia

- `npm ci --offline --no-audit --no-fund`, lint, typecheck y build de frontend y backend completados sin cambios de dependencias.
- Vitest/V8 aprobó 42 pruebas en 7 archivos, incluidas 3 de integración HTTP con el cliente frontend, Express y MongoDB efímero. Cobertura frontend de líneas 89,73 %, ramas 80,81 %, sentencias 87,45 % y funciones 86,19 %.
- La verificación cubrió cookie HttpOnly y revocación, acceso por roles, cuenta desactivada, registro y navegación de interfaz en jsdom, errores HTTP, cancelación de consultas obsoletas, catálogo activo, perfil de técnico parcial, filtros DIVIPOLA y respuesta manual con Gemini deshabilitado. MongoDB de desarrollo quedó fuera de las pruebas.

## Siguiente entrega

La navegación a las zonas protegidas ya funciona. La conexión de los formularios y operaciones internas de cliente, técnico y administración queda para sus entregas visuales. La verificación de esta entrega se hizo con jsdom y HTTP real. Falta el recorrido completo en navegador con los módulos internos. El piloto de Gemini y la confirmación de revocación de la clave anterior siguen pendientes del Product Owner.
