# Matriz de trazabilidad del Sprint 2

CODEX-02 · SRS v1.0, pp. 3–8 y 10 · Ningún caso de ejecución se ha corrido. **B** significa bloqueado por backend, **P** depende de la planificación o de otra fase, **D** tiene evidencia documental parcial. Los identificadores de casos son referencias de diseño. Los criterios y fixtures están en el [plan](TEST_PLAN.md).

## Requisitos funcionales

| ID / historia | PB previsto / operación | Caso favorable | Caso adverso | Estado |
| --- | --- | --- | --- | --- |
| RF-001 / HU-01 | PB-07 · POST /auth/register | AUTH-01 crea CLIENT y TECHNICIAN con consentimiento | AUTH-02 rechaza correo equivalente, falta de consentimiento y rol ADMIN | B |
| RF-002 / HU-02 | PB-07 · POST /auth/login | AUTH-03 credencial válida emite sesión | AUTH-04 credencial inválida o cuenta inactiva no emite sesión | B |
| RF-003 / HU-02 | PB-07 / PB-11 · rutas protegidas | AUTH-05 rol habilitado y objeto autorizado | AUTH-06 sesión ausente o rol incorrecto y acceso a objeto ajeno | B |
| RF-004 / HU-03 | PB-08 · GET y PATCH /me | PROFILE-01 leer y cambiar nombre propio | PROFILE-02 entrada inválida o propiedades de rol y cuenta fuera del esquema | B |
| RF-005 / HU-04 | PB-08 · GET y PUT /technicians/me | PROFILE-03 guardar especialidades activas, ubicación y disponibilidad | PROFILE-04 rechazar categoría inexistente/inactiva y rol ajeno | B |
| RF-006 / HU-05 | PB-08 · GET /categories | CAT-01 lista pública de activas | CAT-02 omite inactivas | B |
| RF-007 / HU-05 | PB-08 · GET /services | CAT-03 lista servicios activos y filtra por categoría | CAT-04 excluye servicios inactivos y verifica criterio de categoría inactiva | B |
| RF-008 / HU-06 | PB-08 · GET /technicians | TECH-01 filtra por especialidad, departamento y municipio | TECH-02 parámetros inválidos, localidad incompatible y resultados ajenos al filtro | B |
| RF-009 / HU-06 | PB-08 · GET /technicians/{id} | TECH-03 devuelve perfil público elegible | TECH-04 ID inexistente y ausencia de campos privados | B |
| RF-010 / HU-07 | PB-10 · POST /recommendations | AI-01 acepta descripción válida | AI-02 rechaza vacío y entradas fuera de rango | B |
| RF-011 / HU-07 | PB-10 · POST /recommendations | AI-01 recomienda categoría activa | AI-03–AI-11 y AI-14 cubren incertidumbre, fallos, catálogo y salida insegura | B |
| RF-012 / HU-07 | PB-10 / PB-14 · GET /categories y POST /requests | AI-12 elegir manualmente y crear solicitud explícitamente | AI-08, AI-12 fallback y rechazo de servicio inválido | B / P |
| RF-013 / HU-08 | PB-09 · POST /requests | REQ-01 persiste PENDING y asignación | REQ-02 rechaza IDs y referencias incompatibles o inactivas | B |
| RF-014 / HU-09 | PB-09 · GET /requests y GET /requests/{id} | REQ-03 dueño y asignado ven sus solicitudes | REQ-04 tercero queda excluido de lista y detalle | B |
| RF-015 / HU-10 | PB-09 · PATCH /requests/{id}/status | STATE-01 asignado acepta o rechaza PENDING | STATE-02 técnico distinto o estado previo inválido se rechaza | B |
| RF-016 / HU-11 | PB-09 · PATCH /requests/{id}/status | STATE-03 asignado inicia y completa en orden | STATE-04 no salta etapas ni reabre estados terminales | B |
| RF-017 / HU-12 | PB-09 · PATCH /requests/{id}/status | STATE-05 titular cancela PENDING o ACCEPTED | STATE-06 tercero o petición ya iniciada se rechaza | B |
| RF-018 / HU-13 | PB-17 · POST /requests/{id}/review | REVIEW-01 titular califica COMPLETED | REVIEW-02 duplicado, estado incorrecto, tercero y rating inválido | P |
| RF-019 / HU-13 | PB-17 · GET /technicians/{id}/reviews | REVIEW-03 lista pública del técnico | REVIEW-04 recurso inexistente y ausencia de identificadores privados | P |
| RF-020 / HU-14 | TRD Sprint 3 · /admin/categories y /admin/services | ADMIN-01 ADMIN crea, edita y desactiva | ADMIN-02 rol no autorizado, slug duplicado, referencia inválida y no eliminación | P |
| RF-021 / HU-15 | TRD Sprint 3 · GET /admin/users y PATCH /admin/users/{id}/active | ADMIN-03 ADMIN consulta y cambia estado permitido | ADMIN-04 deniega rol ajeno, último ADMIN y operación con sesión de cuenta desactivada | P |
| RF-022 / HU-16 | TRD Sprint 3 · GET /admin/metrics y GET /admin/requests | ADMIN-05 devuelve métricas y supervisión según fixtures | ADMIN-06 rol ajeno y filtros inválidos según reglas aprobadas | P |
| RF-023 / HU-02 | PB-07 · POST /auth/logout | AUTH-07 204 sin cuerpo, cookie expirada y jti revocado | AUTH-08 reuso de la sesión de fixture da 401 | B |
| RF-024 / HU-09 | PB-09 · GET /requests/{id} y supervisión ADMIN | STATE-07 orden, actor y fecha de cada transición | STATE-08 una única entrada en una carrera y ninguna ante escritura rechazada | B / P |

## Requisitos no funcionales

| ID | Nivel / fase | Caso favorable | Caso adverso | Estado |
| --- | --- | --- | --- | --- |
| RNF-001 | Integración · PB-07 | AUTH-09 hash bcrypt verificable en la BD aislada | AUTH-10 valores sin hash, exposición y límite en bytes según OAS-04 | B |
| RNF-002 | Operación · PB-20 | OPS-01 HTTPS y Secure en entorno de producción autorizado | OPS-02 verificar política ante tráfico sin TLS y cookie insegura | P |
| RNF-003 | API · PB-07 a PB-11 | HTTP-01 cada escritura admite datos válidos | HTTP-02 tipos incorrectos, campos extra, límites y referencias inválidas | B |
| RNF-004 | API · PB-07 a PB-11 | PRIV-01 acceso y proyección para actor autorizado | PRIV-02 recurso ajeno, sesión revocada, técnico sin aceptación | B |
| RNF-005 | Código y configuración · PB-10 / PB-11 | OPS-03 clave leída por componente de servidor | OPS-04 ausencia en código cliente, repositorio, respuesta y logs | D / B |
| RNF-006 | Navegador · PB-12 | UI-01 completar flujo a 360 px | UI-02 detectar desborde y controles cortados a 360 px | P |
| RNF-007 | Rendimiento · PB-18 | OPS-05 p95 <2 s con 20 usuarios concurrentes, excluida IA | OPS-06 p95 ≥2 s hace fallar la comprobación | P |
| RNF-008 | Unidad / API · PB-10 | AI-01 y AI-07 respuesta válida dentro del plazo | AI-07–AI-10 fallback al vencer o fallar proveedor | B |
| RNF-009 | Revisión y pruebas · PB-06 a PB-11 | CODE-01 módulos testeables en puntos de entrada normales | CODE-02 detectar duplicación o acoplamiento que rompa aislamiento | B |
| RNF-010 | Navegador · PB-12 / PB-19 | UI-03 navegar por teclado, foco visible y etiquetas | UI-04 detectar barreras de foco, nombre accesible y contraste | P |
| RNF-011 | Integración · PB-06 | DB-01 datos conservados tras reiniciar la aplicación | DB-02 MongoDB indisponible produce el resultado de salud acordado | B |
| RNF-012 | Contrato · PB-11 | HTTP-03 YAML, referencias y respuestas conformes | HTTP-04 el validador detecta estado, tipo o campo fuera de contrato | D / B |
| RNF-013 | Producto, privacidad y legal · PB-11 / PB-20 | PRIV-03 consentimiento registrable y evidencia de proceso para titulares | PRIV-04 ausencia de consentimiento o exposición no autorizada | D / P |
| RNF-014 | API · PB-11 | HTTP-05 Error comprensible con campos acordados | HTTP-06 salida ajena al esquema, stack, datos personales o secreto | B |
| RNF-015 | Fixtures y seed · PB-06 / PB-11 | DB-03 seed repetible con perfiles y catálogo ficticios | DB-04 guardas impiden usar fixtures o limpieza fuera de pruebas | B |

## Reglas de negocio

| ID | Referencia | Caso favorable | Caso adverso | Estado |
| --- | --- | --- | --- | --- |
| RN-001 | PB-07 · registro | AUTH-01 correo normalizado persistido | AUTH-02 duplicado normalizado, incluso concurrente | B |
| RN-002 | PB-07 · registro | AUTH-01 alta de cliente y técnico | AUTH-02 alta pública de administrador denegada | B |
| RN-003 | PB-07 · aprovisionamiento | AUTH-11 administrador aprovisionado por vía controlada | AUTH-12 alta pública y cambio de rol por perfil denegados | B |
| RN-004 | PB-09 · crear solicitud | REQ-01 técnico activo y disponible | REQ-02 inactivo o no disponible. STATE-03 conserva ejecución ya aceptada | B |
| RN-005 | PB-09 · crear solicitud | REQ-01 servicio compatible | REQ-02 servicio de categoría ajena a las especialidades | B |
| RN-006 | PB-09 · propiedad | REQ-03 cliente dueño accede a su solicitud | REQ-04 cliente tercero queda excluido | B |
| RN-007 | PB-09 · transiciones | STATE-01, STATE-03 técnico asignado opera | STATE-02 técnico distinto o actor de rol incorrecto no cambia el estado | B |
| RN-008 | PB-09 · estados | STATE-01, STATE-03, STATE-05 transiciones válidas | STATE-04, STATE-06, STATE-08 transición prohibida o concurrente sin duplicar historial | B |
| RN-009 | PB-17 · reseñas | REVIEW-01 una valoración en COMPLETED | REVIEW-02 duplicado en serie y concurrente y estado no finalizado | P |
| RN-010 | PB-17 · reseñas | REVIEW-01 límites enteros 1 y 5 | REVIEW-02 cero, seis y fracciones | P |
| RN-011 | PB-10 / PB-14 · IA | AI-01, AI-12 recomendar y confirmar o cambiar categoría | AI-11, AI-12 una recomendación por sí sola deja intactas las solicitudes | B / P |
| RN-012 | PB-09 · privacidad | PRIV-01 cliente titular, ADMIN autorizado y técnico tras aceptar | PRIV-02 previa a aceptación, REJECTED y cancelada sin aceptación previa | B |
| RN-013 | PB-09 / administración · persistencia | STATE-07 historial retenido tras cambios válidos y desactivación | ADMIN-02 borrado ordinario fuera del contrato y sin pérdida histórica | B / P |
| RN-014 | PB-08 / PB-09 · catálogo | REQ-01 activo con categoría activa | REQ-02 servicio o categoría inactiva no permite alta | B |
| RN-015 | PB-07 / administración · sesión | AUTH-05 sesión válida y usuario activo operan | AUTH-04, ADMIN-04 usuario desactivado y sesión previa denegados | B / P |
