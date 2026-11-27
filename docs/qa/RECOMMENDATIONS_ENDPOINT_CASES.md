# Casos de aceptación de POST /api/v1/recommendations

PB-07, PB-08, PB-10 y PB-11 · RF-003, RF-006, RF-010–RF-012, RF-023 · RN-011, RN-015 · RNF-004, RNF-008, RNF-014.

Esta especificación concreta los casos AUTH, CAT y AI del [plan de pruebas](TEST_PLAN.md) para ejecutarlos contra la aplicación Express real con Supertest. El backend entregado dispone de salud y documentación. La sesión, el catálogo y el montaje protegido de la ruta siguen pendientes.

## Preparación

Usar una instancia MongoDB efímera propia en loopback y una base con nombre único. Reutilizar las entidades de prueba de Antigravity cuando se entreguen. Crear un cliente activo, uno inactivo, un técnico, un administrador aprovisionado por el fixture y categorías activa e inactiva. Obtener cookies por login del backend. Los escenarios de revocación y desactivación deben comenzar con una cookie que haya recibido 200 en la misma ruta.

Inyectar el doble de Gemini en el punto acordado de la aplicación. Registrar invocaciones a la consulta de catálogo, al proveedor y a cualquier escritura de negocio. Las denegaciones de sesión o rol deben terminar antes de consultar el catálogo o llamar a Gemini. Validar código, tipo de contenido y cuerpo contra la operación de OpenAPI. Verificar ausencia de PII, secretos, trazas y cuerpo del proveedor en logs y respuestas.

| Caso y trazabilidad | Condición y acción | Resultado esperado |
| --- | --- | --- |
| REC-01 · AUTH-05, AI-01 | Cliente activo con sesión de login, descripción válida y categoría activa desde catálogo real. | 200 AIResult con ID activo y needsClarification false. La explicación pide confirmación. Una llamada al proveedor y cero escrituras de negocio. |
| REC-02 · AUTH-06 | Cookie ausente, vencida o sin sesión vigente. | 401 Error. Catálogo y Gemini quedan sin invocaciones. |
| REC-03 · RN-015 | Desactivar al cliente después de una respuesta exitosa y repetir con la misma cookie. | 401 Error. La decisión usa el estado actual del usuario. Separar este caso de la revocación. |
| REC-04 · AUTH-06, AUTH-12 | Sesiones reales de técnico y ADMIN consultan la ruta de cliente. Probar además campos role y userId fuera del esquema con una sesión válida de cliente. | 403 Error para los otros roles. 400 Error para campos extra con rol admitido. El servidor toma el rol de la sesión y el usuario persistidos. Cero invocaciones de Gemini. |
| REC-05 · AUTH-07/08 | Cliente obtiene 200, hace logout con su sesión y se repite la solicitud con la cookie original capturada por el test. | Logout 204, nueva solicitud 401. Validar revocación persistida con un agente HTTP distinto. Cero llamadas adicionales al proveedor. |
| REC-06 · CAT-01/02, AI-04/05 | Poner una categoría activa y una inactiva. Comprobar el catálogo enviado y configurar al doble para sugerir el ID inactivo y un ID inexistente, por separado. | Solo se envía la activa. Cada ID fuera del catálogo activo termina en 200 con categoryId null, needsClarification true. |
| REC-07 · AI-05 | El doble espera una barrera. Desactivar la categoría en MongoDB antes de liberar una sugerencia para ese ID. | Confirmar vigencia del ID antes de responder y entregar selección manual si ya está inactivo. La consulta final queda dentro del presupuesto total. |
| REC-08 · AI-14, AI-12 | Catálogo vacío. Repetir con catálogo activo pero proveedor sin configurar. | 200 con alternativa manual y cero llamadas al SDK. La selección posterior usa el catálogo activo y exige acción explícita del cliente. |
| REC-09 · AI-02 | Cliente activo envía descripción ausente, vacía, fuera de límites o un objeto con campos extra. | 400 Error. Se rechaza antes de enviar datos al proveedor. |
| REC-10 · AI-07 | Consumir una parte controlada de los 15 s en el catálogo y comprobar el tiempo restante del proveedor. Repetir si el catálogo agota ese presupuesto. | 200 manual dentro del presupuesto, cancelación local del proveedor si se inició y cero llamadas si el presupuesto se agotó por completo antes de invocarlo. |
| REC-11 · AI-09 | Alcanzar el límite local con la sesión de un cliente. En otro caso, el doble del proveedor devuelve 429. | Límite local, 429 Error y cero llamadas en la solicitud limitada. Cuota del proveedor, 200 manual. Reiniciar el rate limiter entre casos para eliminar interferencias. |
| REC-12 · AI-11/13, RN-011 | Descripción con datos ficticios y texto que pide añadir un rol. El doble incluye un campo de rol. Repetir con éxito y explicación de proveedor que contiene texto no permitido. | La descripción viaja como datos minimizados. La salida con campo extra acaba en fallback. El éxito usa explicación local, sin eco y sin escrituras. |
| REC-13 · AI-08/10, RNF-014 | Simular fallo del catálogo y, por separado, fallo del proveedor o salida inválida. | Un fallo interno real usa Error genérico según contrato y política acordada para catálogo. Las fallas del proveedor dan 200 con alternativa manual. |

## Contratos requeridos

- PB-07 entrega la sesión revocable y las guardas de cliente. El borrador de Antigravity usa `createAuthMiddleware(jwtSecret)`, `requireRole('CLIENT')` y `req.auth.userId`. Confirmar los exports y el orden con el commit de entrega.
- PB-08 entrega el lector de categorías activas y el mecanismo para confirmar vigencia del ID sugerido. Se deben poder preparar fixtures activos e inactivos con el esquema real.
- Antigravity y CODEX-02 coordinan montaje, rate limiter, nombres de exports y la variable para el entorno MongoDB de pruebas (hoy `FIXGO_TEST_MONGODB_URI` en QA). Las pruebas reutilizarán el mismo middleware de la ruta de producción. La confirmación visual de la recomendación se comprueba en Sprint 3.
