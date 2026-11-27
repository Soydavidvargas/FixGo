# Controles de seguridad del Sprint 2

CODEX-02 · 27 de noviembre de 2026 · Revisión local de diseño. Validación de controles pendiente del backend.

La evidencia de cada control debe identificar el commit, archivo, caso, resultado y entorno. Usar fixtures ficticios, MongoDB aislado y dobles del proveedor. Las referencias API1 a API10 corresponden a la edición 2023. [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/).

| Familia | Control que se debe verificar | Evidencia prevista |
| --- | --- | --- |
| API1 · BOLA/IDOR | Verificar titularidad o asignación en listas, detalles, cambios de estado y reseñas. Aplicar la autorización también al historial. | REQ-03/04, STATE-02/06, REVIEW-02, revisión de los filtros de consulta. |
| API2 · Autenticación | Validar firma, expiración, jti y usuario activo en cada operación. Revocar y expirar cookie en logout. Verificar bcrypt, correo único y límites de login. | AUTH-01–10, inspección del índice, atributos HTTP y datos persistidos. |
| API3 · Propiedades | Validar esquemas estrictos, asignación permitida de campos y proyección de usuario, técnico, reseña, solicitud e historial. Asegurar que no salgan passwordHash ni datos privados. | PROFILE-02, PRIV-01/02, REVIEW-04 y HTTP-02. |
| API4 · Recursos | Aplicar límites JSON, paginación, rate limit de login y de IA, plazo total de IA y manejo de respuestas tardías. | Casos de tamaño, límites y error controlado, AI-07/09 y OPS-05/06. |
| API5 · Funciones | Aplicar rol a cada operación administrativa. Aprovisionar ADMIN por vía controlada y conservar al menos un administrador activo. | AUTH-11/12, ADMIN-02/04/06 e inspección de la condición de actualización. |
| API6 · Flujos de negocio | Aplicar transiciones atómicas, unicidad de reseña y relaciones activas. Revisar invariantes ante acciones simultáneas. La recomendación requiere una acción posterior del cliente para solicitar. | STATE-01–08, REVIEW-02, ADMIN-04 y AI-12. |
| API7 · SSRF | Verificar que URLs y destinos del proveedor estén controlados por configuración del servidor y que una descripción no pueda seleccionar destinos ni activar herramientas. | Revisión local del adaptador, de la configuración y de los argumentos recibidos por el doble. |
| API8 · Configuración | Comprobar HTTPS y cookie Secure en entorno previsto, HttpOnly y SameSite=Lax, CORS restrictivo, verificación Origin en escrituras, headers Helmet y errores redaccionados. | Revisar configuración y comparar orígenes de fixture permitido y denegado antes de la escritura. |
| API9 · Inventario | Correlacionar rutas montadas, versiones y Swagger con OpenAPI. Verificar que rutas de desarrollo y configuraciones de prueba queden fuera del entorno publicado. | Inventario de rutas por commit, revisión de build y configuración efectiva por entorno. |
| API10 · Consumo externo | Verificar minimización, catálogo activo, esquema Zod, fallback, 15 s y ausencia de herramientas o efectos. Confirmar que el SDK y su versión coincidan con el lockfile. | AI-01–14 y revisión del adaptador en el backend. |
| MongoDB y validación | Todas las escrituras pasan por Zod. Los parámetros llegan a las consultas con tipos y campos admitidos. Comprobar referencias, unicidad, concurrencia y ausencia de objetos arbitrarios en filtros. | HTTP-01/02, DB-01/03 y análisis de validadores y repositorios. |
| Secretos y dependencias | Revisar índices Git, archivos de configuración y artefactos por secretos sin registrar sus valores. Auditar dependencias a partir del lockfile entregado. | OPS-03/04 y salida de auditoría ligada a versión y fecha. |
| Privacidad Colombia | Revisar aviso, finalidad, autorización y evidencia aplicable. Verificar que el proceso permita acceso, actualización o rectificación y contemple las solicitudes de supresión según corresponda. Revisar retención, destinatarios, tratamiento por Gemini y logs con responsable de privacidad. | PRIV-03/04, AI-13, revisión del tratamiento y decisión del responsable. [Ley 1581 de 2012, arts. 4, 8, 9, 12 y 17](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981). |

Para Gemini, confirmar modelo, cuota y facturación en el proyecto autorizado. La capa gratuita se rige por condiciones de tratamiento de contenido propias. Usar exclusivamente entradas sintéticas en una prueba real autorizada y revisar las condiciones antes de habilitar tráfico de usuarios. [Cuotas de Gemini API](https://ai.google.dev/gemini-api/docs/rate-limits), [facturación](https://ai.google.dev/gemini-api/docs/billing), [términos de tratamiento](https://ai.google.dev/gemini-api/terms).

Los hallazgos verificables se registran en el [informe de seguridad](SECURITY_AUDIT_REPORT.md).
