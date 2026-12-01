# Sprint 3 · Fase 0 de integración frontend

**Base aprobada:** `develop@3a2fdf4`. El Product Owner aceptó condicionalmente el Sprint 2 y autorizó el Sprint 3 en modo manual. SEC-07 quedó verificado. Se reutiliza la evidencia de 113 pruebas aprobadas y cobertura de 87,44 % de líneas y 82,61 % de ramas. La revocación de la clave anterior y el piloto real de Gemini quedan pendientes del Product Owner. MongoDB de desarrollo permanece separado de QA. [Informe del Sprint 2](../../qa/SPRINT2_FINAL_ACCEPTANCE.md)

OpenAPI define el contrato HTTP. La SRS prevalece al decidir comportamiento, el TRD sirve de guía técnica y el diseño y los mockups definen la referencia visual. La preparación cubre PB-12 a PB-17 del plan de ejecución. Las fases de código esperan la infraestructura integrada y autorizada de Antigravity.

## Operaciones del frontend

Las rutas de la tabla son relativas a `/api/v1`. Los identificadores y códigos DIVIPOLA se manejan como cadenas. Obtener los parámetros del contrato por operación, omitir los filtros vacíos y conservar los ceros iniciales. Las listas son arrays. Cuando el endpoint admite paginación, los valores predeterminados son `page=1` y `limit=20`, con máximo de 100.

| Módulo | Método y ruta | Cuerpo JSON | Éxito |
| --- | --- | --- | --- |
| Sistema | GET /health | — | 200 Health |
| Auth pública | POST /auth/register | Register | 201 User |
| Auth pública | POST /auth/login | Login | 200 User |
| Sesión | POST /auth/logout | — | 204 |
| Perfil autenticado | GET /me | — | 200 User |
| Perfil autenticado | PATCH /me | ProfileUpdate | 200 User |
| Perfil técnico | GET /technicians/me | — | 200 Technician |
| Perfil técnico | PUT /technicians/me | TechnicianUpdate | 200 Technician |
| Catálogo público | GET /categories | — | 200 Category[] |
| Catálogo público | GET /services | — | 200 Service[] |
| Búsqueda pública | GET /technicians | — | 200 Technician[] |
| Perfil público | GET /technicians/{id} | — | 200 Technician |
| Reseñas públicas | GET /technicians/{id}/reviews | — | 200 Review[] |
| Asistente del cliente | POST /recommendations | AIInput | 200 AIResult |
| Solicitud del cliente | POST /requests | RequestInput | 201 Request |
| Historial cliente/técnico | GET /requests | — | 200 Request[] |
| Detalle por rol | GET /requests/{id} | — | 200 Request |
| Estado cliente/técnico | PATCH /requests/{id}/status | StatusInput | 200 Request |
| Reseña del cliente | POST /requests/{id}/review | ReviewInput | 201 Review |
| Catálogo admin | GET /admin/categories | — | 200 Category[] |
| Catálogo admin | POST /admin/categories | CategoryInput | 201 Category |
| Catálogo admin | PUT /admin/categories/{id} | CategoryInput | 200 Category |
| Catálogo admin | GET /admin/services | — | 200 Service[] |
| Catálogo admin | POST /admin/services | ServiceInput | 201 Service |
| Catálogo admin | PUT /admin/services/{id} | ServiceInput | 200 Service |
| Usuarios admin | GET /admin/users | — | 200 User[] |
| Usuarios admin | PATCH /admin/users/{id}/active | ActiveInput | 200 User |
| Indicadores admin | GET /admin/metrics | — | 200 Metrics |
| Solicitudes admin | GET /admin/requests | — | 200 Request[] |

`GET /services` acepta `categoryId`. La búsqueda de técnicos admite `categoryId`, `departmentCode`, `municipalityCode`, `page` y `limit`. Usar localidad validada y omitir o reiniciar el municipio al cambiar de departamento. El panel admin usa `GET /admin/requests` para listar y el detalle común para consultar. No expone transiciones administrativas.

## Contratos TypeScript

Las firmas se derivan de `operations` y `components` generados a partir de [OpenAPI](../../../openapi.yaml) cuando se acuerde el mecanismo con Antigravity. La previsualización describe la frontera de consumo. Evita duplicar esquemas o importar modelos internos del backend. El registro usa el rol restringido de `Register`; el rol de sesión se obtiene de `User`. Se mantiene la opcionalidad de `User.email`, `Error.requestId` y la dirección proyectada en `Request`.

```ts
import type { components, operations } from './openapi.generated';

type Operation = keyof operations;
type Json<T> = T extends { content: { 'application/json': infer Value } } ? Value : never;
type Responses<K extends Operation> = operations[K]['responses'];

export type Body<K extends Operation> =
  Json<operations[K] extends { requestBody?: infer Value } ? Value : never>;
export type Response<K extends Operation, Status extends keyof Responses<K>> =
  Json<Responses<K>[Status]>;
export type Query<K extends Operation> =
  NonNullable<operations[K] extends { parameters: { query?: infer Value } } ? Value : never>;
export type Path<K extends Operation> =
  NonNullable<operations[K] extends { parameters: { path?: infer Value } } ? Value : never>;

type User = components['schemas']['User'];
export type Session =
  | { state: 'checking' }
  | { state: 'anonymous'; reason?: 'session-ended' }
  | { state: 'authenticated'; user: User }
  | { state: 'unavailable' };

export type ApiFailure =
  | { kind: 'http'; status: number; error?: components['schemas']['Error'] }
  | { kind: 'network' | 'invalid-response' | 'aborted' };
```

`Response<'post_auth_logout', 204>` representa una respuesta sin JSON. El transporte devolverá explícitamente `void` en ese caso. Para un error HTTP, conservar el estado y el código estructurado cuando existan. La cabecera `Content-Type: application/json` se envía al enviar un cuerpo JSON. La cancelación usa `AbortSignal` en lecturas obsoletas de búsqueda o navegación. Una cancelación de cliente no implica que una escritura haya sido revertida.

## Autenticación, protección y experiencia de error

- Usar `fetch` con `credentials: 'include'` y ruta base `/api/v1` sobre el proxy de mismo origen. En desarrollo, alinear el origen real del navegador con `APP_ORIGIN`. El navegador envía `Origin` en escrituras aplicables. El servidor rechaza orígenes ajenos y en producción exige origen en escrituras con cookie. JavaScript no lee la cookie ni persiste el JWT.
- `GET /me` inicia la sesión y evita mostrar rutas protegidas hasta resolverla. El registro `201` no inicia sesión. El login `200` hidrata el usuario en memoria. El logout `204` confirma revocación y limpia estado. Si falla, informar y permitir reintentar o verificar la sesión antes de prometer que terminó. Mantener solo destinos internos al conservar la ruta de retorno.
- `401` en una ruta protegida invalida el estado de sesión de esa generación. En login, `401` se muestra en el formulario. Un `401` previo o abortado no debe invalidar una sesión nueva. La API puede responder de forma indistinguible a expiración, revocación o desactivación. Mostrar un mensaje común cuando no se conozca la causa. Las guardas por rol son de navegación. El backend decide rol y propiedad.
- `400` orienta a corregir entradas. `403` muestra permisos u origen sin cerrar la sesión. `404` usa el mismo tratamiento para recursos inexistentes o ajenos. `409` conserva el formulario y recarga el estado relevante si hay conflicto. `413` indica el límite de 32 KiB JSON. `429` limita reintentos y respeta `Retry-After` si existe. `5xx` y red muestran error recuperable sin trazas. Los fallos de bootstrap no se presentan como sesión anónima.
- Navegación y formularios conservan estados de carga, vacío y error sin anunciar éxito antes de la respuesta. Renderizar descripciones, reseñas y errores como texto. No persistir ni registrar direcciones, credenciales o descripciones. El técnico recibe dirección solo si la proyección del servidor la incluye tras aceptar. Nunca completarla con datos inferidos o cacheados de otro rol.
- Con Gemini deshabilitado, la selección manual por categorías activas funciona desde el inicio. `categoryId: null` y `needsClarification: true` muestran la alternativa manual. Si se recibe una sugerencia válida en una futura activación, el cliente debe confirmarla o cambiarla. La categoría filtra el servicio. Solo la confirmación explícita envía `POST /requests` con `technicianId`, `serviceId`, `description` y `location`. Ninguna sugerencia crea una solicitud.

## Pruebas que se implementarán con la infraestructura

Reutilizar Vitest, Supertest y Playwright según el TRD. Los E2E usan navegador, backend real y MongoDB efímero con datos ficticios y Gemini deshabilitado. Usar roles y propietarios distintos, estados iniciales reproducibles y selectores por rol o etiqueta. Ninguna prueba escribe en MongoDB de desarrollo.

| PB y trazabilidad | Prueba y evidencia de salida |
| --- | --- |
| PB-12 · RNF-006, RNF-010, RNF-012, RNF-014 | Vitest de 204 sin JSON, errores 400/401/403/404/409/413/429/500, respuesta inesperada, aborto y estado de carga. Playwright a 360 px sin desborde, recorrido por teclado, foco y etiquetas asociadas. |
| PB-13 · RF-001–003, RF-023, RN-001–003, RN-015 | Registro CLIENT/TECHNICIAN con consentimiento; duplicado y rol ADMIN denegados. Login, recarga con cookie, rutas directas por rol, logout, cuenta inactiva o sesión revocada y cambio de sesión con peticiones pendientes. Confirmar mutaciones con origen permitido y rechazo de origen ajeno mediante Supertest. |
| PB-14 · RF-004, RF-006–014, RN-004–006, RN-011, RN-014 | Catálogo, filtros geográficos, perfil público y selección manual. Crear y recargar solicitud real sin Gemini. Probar catálogo inactivo, localidad inválida, técnico no disponible, servicio incompatible y doble envío. Verificar que el asistente no crea solicitudes. |
| PB-15 · RF-005, RF-015–016, RF-024, RN-007–008, RN-012 | Perfil técnico persistente, especialidades, disponibilidad y solicitudes asignadas. Rechazar o aceptar; iniciar y completar solo cuando corresponda. Comprobar dirección omitida antes de aceptar y acceso denegado al técnico ajeno. |
| PB-16 · RF-020–022, RN-003, RN-013, RN-015 | Indicadores y catálogo reales. Alta/edición, desactivación y conservación de históricos. Afirmar que usuario sin rol obtiene 403 y que SEC-07 conserva al último ADMIN activo. |
| PB-17 · RF-014, RF-017–019, RF-024, RN-008–010 | Historial propio y transiciones. Cancelar en PENDING o ACCEPTED; rechazar después. Tras COMPLETED, guardar una única reseña de 1–5 y verla en la vista pública sin identificadores privados. |

## Coordinación con Antigravity y siguiente entrega

- Antigravity conserva la infraestructura, los componentes visuales, el router inicial y los archivos del workspace frontend. Codex reserva las pruebas E2E, la revisión de contrato y los informes. Los módulos de infraestructura, dependencias y lockfile se incorporan desde su entrega autorizada.
- Antes de editar el cliente API, el estado de sesión, los servicios o las conexiones de páginas, confirmar por handoff los paths concretos, el responsable y el commit de relevo. Solicitar commit base, comando de arranque, proxy y origen, rutas, firmas de componentes, estados de carga/error y espacios para pruebas. Usar `frontend/src/lib/` y `frontend/src/services/` únicamente si coinciden con la estructura entregada y la cesión acordada.
- Para continuar a la Fase 1, recibir e integrar la infraestructura autorizada y comprobar sus scripts y su árbol de cambios. Coordinar el mecanismo de tipos y su ubicación antes de cambiar dependencias o configuración. Luego conectar primero el transporte y la sesión; el primer recorrido completo debe ser con selección manual, autorización y privacidad verificadas.

## Verificación de Fase 0

Se cotejaron las 29 operaciones, sus cuerpos y sus respuestas exitosas contra `openapi.yaml`. El compilador TypeScript existente pasó seis comprobaciones sobre una representación de las declaraciones derivada del contrato en memoria. Quedan pendientes la generación definitiva y las pruebas de la aplicación frontend tras la entrega de Antigravity.
