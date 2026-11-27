# Revisión de contrato API

CODEX-02 · 27 de noviembre de 2026 · Revisión documental de OpenAPI 3.0.3

## Inventario comprobado

El contrato y el anexo del TRD, pp. 3–4, enumeran las mismas 29 operaciones y sus roles. La API usa `/api/v1`, seguridad por cookie `fixgo_session` para las rutas protegidas y acceso público explícito para las públicas. Los códigos de éxito son 200 para lecturas, cambios y recomendación, 201 para las altas documentadas y 204 sin cuerpo para logout. Todas las operaciones listan el mismo bloque de siete errores. El [informe de validación](API_VALIDATION_REPORT.md) registra las comprobaciones realizadas.

| Operaciones | Contrato revisado |
| --- | --- |
| Salud, alta, login y logout | GET /health público. POST /auth/register público con roles CLIENT o TECHNICIAN y consentimiento. Login público con Set-Cookie documentado. Logout autenticado de los tres roles. |
| Perfiles y catálogo | GET/PATCH /me para los tres roles autenticados. GET/PUT /technicians/me para TECHNICIAN. GET /categories, /services, /technicians, /technicians/{id} y /technicians/{id}/reviews públicos. |
| IA | POST /recommendations de CLIENT. AIInput con texto de 10–1000 caracteres y AIResult con categoryId anulable, explanation y needsClarification. |
| Solicitudes y reseñas | POST /requests de CLIENT. GET /requests de CLIENT y TECHNICIAN. GET /requests/{id} incluye ADMIN. PATCH /requests/{id}/status de CLIENT y TECHNICIAN. POST /requests/{id}/review de CLIENT. |
| Administración | GET y POST de categorías y servicios, PUT por ID, GET de usuarios y PATCH de estado de usuario, GET de métricas y solicitudes. Todas de ADMIN. |

## Discrepancias y huecos del contrato

| ID | Evidencia | Efecto y decisión pendiente |
| --- | --- | --- |
| OAS-01 | SRS RN-012, TRD §03 y `Request.location` en OpenAPI. El esquema permite address y la descripción de GET detalle menciona proyección. El mismo Request se reutiliza en lista, alta, cambios de estado y administración. | Un validador de esquema aprobaría una dirección visible al actor incorrecto. Documentar visibilidad en cada operación, incluidos REJECTED y CANCELLED según historial de aceptación. Confirmar la lectura de la regla abreviada de AGENTS.md frente a las excepciones explícitas para propietario y ADMIN autorizado. |
| OAS-02 | SRS RN-007/RN-008, modelo en p. 10 y TRD §05. OpenAPI `StatusInput` admite los seis estados y la ruta solo declara los dos roles generales. | Documentar tabla actor-origen-destino, propiedad, estados terminales y semántica de 409. Precisar cuándo un actor con rol permitido obtiene 403 por acción indebida o 404 por objeto fuera de su alcance. La implementación debe obedecer la SRS. |
| OAS-03 | TRD §08 y OpenAPI `info.description` fijan página 1, límite 20, máximo 100. Los parámetros de paginación son enteros sin mínimos, máximos ni defaults. Algunas listas carecen de parámetros. | Precisar cuáles listas paginan, valores por defecto y error ante valores inválidos. Los cuerpos de éxito son arrays en el contrato actual. Ningún metadato de paginación se da por aprobado. |
| OAS-04 | TRD §03 limita bcrypt a 72 bytes UTF-8. `Register.password` usa maxLength 72 en caracteres y `Login.password` carece de límite. | Alinear documentación y validación Zod sobre bytes y tratamiento del login. Cubrir límites ASCII y multibyte sin truncamiento. |
| OAS-05 | TRD §03/§08 exige cookie, revocación, Origin y errores controlados. OpenAPI documenta Set-Cookie solo para login y el esquema Error exige code/message con requestId opcional. | Confirmar obligatoriedad de requestId y fijar contrato de headers en login/logout. Documentar códigos por causa, incluidos origen no permitido y cuerpo fuera de límite. |
| OAS-06 | Cada operación lista 400, 401, 403, 404, 409, 429 y 500 con el mismo texto. /health declara 200 y objetivo de disponibilidad MongoDB, sin resultado específico ante dependencia caída. | Reducir ambigüedad por ruta y decidir qué devolver cuando MongoDB falla. El handoff y Supertest observan 500 DATABASE_UNAVAILABLE con doble. Confirmar que sea la decisión contractual y ejecutar DB-02 con MongoDB aislado. |
| OAS-07 | SRS RF-008 exige filtros, TRD §04 prevé DIVIPOLA antes de producción. `GET /technicians` declara los tres filtros como string libre y `GET /services` y `GET /admin/requests` hacen lo mismo para categoryId. Los filtros `status` también son libres. | Alinear tipos y formatos de filtros, aceptar valores coherentes con el catálogo y definir validación cruzada de códigos geográficos. Confirmar respuesta para filtros inexistentes. |
| OAS-08 | SRS RN-011, contrato IA p. 5 y TRD §06 exigen catálogo vivo, fallback y confirmación. OpenAPI `AIResult` permite cualquier string de categoría y cualquier combinación de categoryId y needsClarification. | Acordar forma exacta de fallback y consistencia de campos. Identificar 429 propio frente a cuota del proveedor, la cual produce alternativa manual. La confirmación y la creación son acciones del cliente. Verificar pertenencia al catálogo en backend. |
| OAS-09 | TRD §04 vincula request.technicianId a `users` y especialidades a `categories`. Los esquemas `Technician.id` y `Review.requestId` no explican la identidad pública. La reseña pública reutiliza el esquema Review y puede incluir requestId. | Definir el ID que devuelve la búsqueda y que POST /requests acepta. Revisar proyección pública de reseña para evitar identificadores internos innecesarios y acordar campos obligatorios del perfil público. |
| OAS-10 | SRS RN-013 y RN-014, HU-05 y HU-14, y TRD §03/§04. Las rutas públicas y de administración no detallan filtros de activos, referencias válidas, preservación de historial ni protección del último ADMIN. | Acordar qué catálogo se ve cuando solo la categoría padre está inactiva y documentar reglas de desactivación y manejo de conflictos. Aplicar las reglas explícitas de la SRS a nuevas solicitudes. |
| OAS-11 | `AIInput.description` declara longitud, pero un string compuesto por espacios puede cumplir el esquema. La SRS exige texto descriptivo y minimización. | Documentar normalización y validación previa al proveedor, incluidos espacios y prueba de límites. |
| OAS-12 | SRS RF-003 es transversal. El TRD §08 también lo indica. OpenAPI declara roles por operación y no incluye RF-003 en sus etiquetas. `GET /health` etiqueta RNF-011, pero un health check no demuestra persistencia. | Mantener RF-003 trazado mediante la matriz y distinguir salud de persistencia. Completar la anotación del contrato tras revisión conjunta. |
| OAS-13 | `Metrics` declara cuatro enteros opcionales y por esquema admite un cuerpo vacío. SRS HU-16 requiere indicadores respaldados por datos. | Acordar campos obligatorios y semántica de cada conteo antes de validar administración. |
| OAS-14 | SRS HU-01 requiere registro y TRD §04 registra consentAt. `Register` exige consent true, pero el contrato no precisa evidencia de autorización ni flujo del aviso de datos. | Confirmar qué evidencia se conserva y cómo se verifica. La revisión legal y del aviso queda en RNF-013. |

| OAS-15 | La infraestructura devuelve 413 para cuerpos de más de 32 KB y sirve /openapi.json y /docs. OpenAPI no declara 413 ni incluye las rutas documentales. | Acordar la documentación de 413 para operaciones con cuerpo y precisar si las rutas de documentación van dentro del inventario público o en documentación operativa. |

## Decisiones para coordinación

| ID | Fuentes | Acción requerida |
| --- | --- | --- |
| DEC-01 | El encargo asigna `sprint2/qa-ai`. AGENTS.md y la guía multiagente usan `feature/PB-XX` tras un commit inicial acordado. | Aplicar la asignación explícita del encargo. El handoff usa sprint2/ai-qa como ejemplo. Falta aportar el commit base que quedará en `develop`. |
| DEC-02 | El encargo asigna PB-10 a CODEX-02. `PROMPT_ANTIGRAVITY.md` y `docs/ai/ANTIGRAVITY_ECC_SETUP.md` incluyen Gemini dentro del trabajo de Antigravity. El informe ECC además lo vincula a RF-009, que en SRS es el perfil público del técnico. | El handoff ANTIGRAVITY-ETAPA1-INFRA confirma la propiedad de CODEX-02 y entrega las interfaces. PB-10 se traza a RF-010–RF-012, RNF-008 y RN-011. Falta integrar la base y acordar el montaje de la ruta con autenticación y catálogo. |
| DEC-03 | SRS p. 8 sitúa calificaciones en PB-17. TRD §11 asigna calificaciones y administración al Sprint 3. El encargo incluye pruebas de ambos para módulos disponibles, y el prompt de Antigravity permite dejarlos pendientes. | Mantener casos en el plan y confirmar si existe una entrega backend aprobada para Sprint 2. Registrar cualquier cambio de alcance antes de puntuar aceptación. |
| DEC-04 | DESIGN.md incluye ejemplos visuales de GPS, pagos, chat y verificación. SRS p. 2 los excluye del MVP. | Aplicar el alcance SRS. Los elementos visuales no generan endpoints ni casos de backend. |

La revisión mantiene el contrato fuente intacto. Resolver OAS-01, OAS-02 y OAS-08 antes de cerrar los casos críticos afectados. Coordinar los demás puntos por el PB correspondiente. [Especificación OpenAPI 3.0.3](https://spec.openapis.org/oas/v3.0.3.html).
