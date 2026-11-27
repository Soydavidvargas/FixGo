# Informe final de IA y QA del Sprint 2

27 de noviembre de 2026 · CODEX-02 · PB-06 a PB-11 · **Integración técnica verificada. Cierre del Sprint 2 no recomendado.**

El backend de Antigravity `1076ace` llegó a `develop` mediante `c1adb40`. QA incorporó el handoff de `475c91f` en la sincronización `482250c`, preservando los cambios de `185fd3e`. La ruta de recomendaciones y sus regresiones quedaron en `534b4fc`. [Handoff de Antigravity](../ai/handoffs/ANTIGRAVITY-DEVELOP-INTEGRACION.md).

## Implementación de recomendaciones

`POST /api/v1/recommendations` está habilitado en la fábrica normal de la aplicación. Usa `RecommendationsMountDeps` para la sesión revocable, el rol CLIENT activo, el límite local y el catálogo real. Zod valida el cuerpo antes de leer el catálogo. El presupuesto de 15 s descuenta el tiempo consumido por las guardas y acota la consulta, Gemini y la segunda comprobación de categoría activa. El servicio cancela su espera local y ofrece selección manual cuando se agota el presupuesto.

El adaptador envía texto minimizado y proyecciones de ID y nombre, con instrucciones separadas y sin herramientas. Valida la salida estructurada, descarta campos extra y devuelve explicaciones locales. La recomendación pide confirmación y carece de efectos sobre solicitudes, roles o usuarios. Si la categoría se desactiva durante la inferencia, la API devuelve una selección manual. La configuración TTS queda deshabilitada.

## Evidencia de ejecución

| Verificación | Resultado |
| --- | --- |
| `npm ci --offline --no-audit --no-fund` | Código 0. Instaló 342 paquetes desde el lockfile del backend integrado. |
| `npm run lint`, `npm run typecheck`, `npm run build` | Código 0 en los tres. |
| `npm run test:coverage` | **92/92** en 14 archivos, con MongoDB 7 aislado y Gemini simulado. V8 registró 87,00% líneas (750/862), 80,42% ramas (337/419), 86,93% sentencias y 95,40% funciones. Las exclusiones existentes son arranque y declaraciones. |
| Seguridad y persistencia | Casos de rol y titularidad, login/logout, sesión vencida o revocada, usuario desactivado, Origin en configuración de producción, direcciones privadas, minimización e inyección de instrucciones. MongoDB conservó el fixture tras recrear la aplicación. |
| Aprovisionamiento CLI | Dos ejecuciones de `create-admin` en otra base aislada conservaron una sola cuenta ADMIN activa con bcrypt coste 12. |
| Operaciones OpenAPI | El documento pasó `swagger-cli validate`. Supertest, Ajv 8.20.0 y fixtures sintéticos verificaron en la aplicación compilada una respuesta exitosa de cada una de las 29 operaciones, con códigos, tipos de contenido, esquemas JSON y encabezados declarados. Las muestras negativas incluyeron 400, 401, 403 y 409. |
| Dependencias y secretos | `npm audit --offline --json` reportó cero coincidencias en modo offline. La búsqueda por firmas conocidas en el índice e historial local no encontró coincidencias. Los archivos privados de entorno están ignorados. |

La suite usó bases únicas dentro de un contenedor efímero de QA con puerto aleatorio de loopback. El contenedor se retiró al terminar. El chequeo de contratos y el de aprovisionamiento usaron bases distintas de las de Vitest. Ningún ensayo transmitió datos a Gemini.

### Operaciones comprobadas

| Grupo | Operaciones y resultados exitosos | Total |
| --- | --- | --- |
| Salud | GET /health 200 | 1 |
| Autenticación | POST /auth/register 201, POST /auth/login 200 y POST /auth/logout 204 | 3 |
| Perfiles | GET y PATCH /me, GET y PUT /technicians/me, todos 200 | 4 |
| Catálogo y búsqueda | GET /categories, /services, /technicians y /technicians/{id}, todos 200 | 4 |
| Recomendación | POST /recommendations 200 en selección manual sin clave. REC-01 a REC-13 verificaron éxito, fallback y errores con dobles. | 1 |
| Solicitudes | POST /requests 201, GET /requests y /requests/{id} y PATCH /requests/{id}/status 200 | 4 |
| Reseñas | POST /requests/{id}/review 201 y GET /technicians/{id}/reviews 200 | 2 |
| Administración | GET, POST y PUT por ID de categorías y servicios, GET /admin/users, PATCH /admin/users/{id}/active, GET /admin/metrics y GET /admin/requests. POST 201 y los demás 200. | 10 |

La verificación cubre el caso exitoso de las 29 operaciones y los errores muestreados. El middleware general devuelve 413 al superar 32 KB y el documento vigente carece de ese código. OAS-15 sigue abierto. Las dos cancelaciones válidas, el rechazo por técnico asignado, el bloqueo por categoría inactiva y el bloqueo por técnico inactivo o indisponible se comprobaron por HTTP.

## Auditoría de seguridad

Los controles comprobados incluyen cookie HttpOnly, sesión persistida revocable, roles, propiedad, bcrypt, restricciones Origin, campos de entrada y salida, proyección de direcciones, historial atómico y manejo seguro del proveedor. SEC-01, SEC-02 y SEC-04 tienen medidas incorporadas en backend. SEC-03 y SEC-06 están cubiertos por regresiones del módulo IA.

| Hallazgo | Severidad | Evidencia y efecto | Estado y acción |
| --- | --- | --- | --- |
| SEC-05 · Swagger en producción | Baja | `backend/src/app.ts:113–116` monta OpenAPI y Swagger en todos los entornos. Expone el inventario de la API. | Abierto. Acordar su exposición antes de producción. |
| SEC-07 · Último administrador | Media | `backend/src/services/admin.service.ts:121–139` cuenta otros administradores activos y modifica el estado en operaciones separadas. La prueba secuencial pasa. El invariante carece de protección concurrente y afecta la disponibilidad de administración. | Abierto. Proteger el invariante de forma atómica y verificarlo con una regresión coordinada. |
| SEC-08 · Clave anterior expuesta | Alta operativa mientras su revocación esté sin confirmar | Exposición informada en el encargo. La revisión del repositorio no encontró firmas conocidas ni archivos de credenciales. El estado de revocación del proveedor requiere confirmación del propietario. | Abierto. Confirmar revocación, revisar uso y configurar la clave de reemplazo exclusivamente en el servidor. |
| SEC-09 · Identificador público de solicitud en reseñas | Baja | El DTO de reseña comparte `requestId` con la respuesta pública según el esquema vigente. El identificador facilita correlación innecesaria. La ruta de solicitud conserva controles de acceso. | Abierto como minimización. Acordar una proyección pública separada antes de cambiar el contrato. |

El catálogo municipal valida formato y prefijo departamental. La verificación contra un padrón municipal autoritativo queda pendiente. La revisión offline de dependencias usa la información disponible localmente y debe complementarse en el entorno de liberación.

## Gemini real y aceptación

El candidato oficial `gemini-3.1-flash-lite` admite texto y salida estructurada. Google publica una capa gratuita para proyectos elegibles y precio estándar de USD 0,25 por millón de tokens de entrada de texto y USD 1,50 por millón de salida en pago. La habilitación, RPM, TPM y RPD dependen del proyecto. Faltan la clave nueva y la verificación del proyecto. El usuario autorizó un intento con posible cargo y el intento quedó pendiente. [Modelo](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) · [Precios](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite) · [Cuotas](https://ai.google.dev/gemini-api/docs/rate-limits).

Las 54 filas de la matriz registran **42 implementadas y verificadas, 8 parciales, 3 pendientes y 1 bloqueada**. La batería automatizada y las 29 respuestas exitosas sustentan la incorporación local de QA e IA a `develop`. Para aceptar el Sprint 2 quedan abiertas la verificación real de Gemini, la revocación de la clave expuesta, el invariante administrativo y la discrepancia OpenAPI de 413. Las comprobaciones de interfaz y despliegue se conservan en sus sprints asignados. [Matriz final](TRACEABILITY_MATRIX.md).
