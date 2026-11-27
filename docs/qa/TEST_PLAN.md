# Plan de pruebas del Sprint 2

CODEX-02 · 27 de noviembre de 2026 · Fases 0 y 1

## Alcance y ejecución

La SRS, pp. 3–5 y 8–10, fija los requisitos, las reglas y el backlog. PB-06 a PB-11 cubren API y MongoDB, autenticación, perfiles y catálogo, solicitudes, Gemini y verificación de API. Los casos de reseñas y administración se diseñan ahora y se ejecutan cuando se entreguen esos módulos y se resuelva DEC-03. Las comprobaciones de interfaz, producción y cierre del MVP quedan programadas según la SRS y el TRD. Cada fila de la [matriz](TRACEABILITY_MATRIX.md) identifica un caso favorable y uno adverso.

1. Confirmar el commit común, el handoff y la propiedad de archivos. Acordar las decisiones de la [revisión del contrato](API_CONTRACT_REVIEW.md) que cambien un resultado esperado.
2. Adoptar la fábrica de Express, el cargador de configuración y los scripts del backend entregado. Usar Vitest para lógica y regresión de IA, Supertest para la API y MongoDB aislado para persistencia, índices y carreras.
3. Ejecutar primero los casos críticos sobre el commit entregado. Para cada corrección o comportamiento nuevo, registrar la evidencia del fallo esperado y repetir el caso tras el cambio. Validar códigos, headers, cuerpo y estado persistido.
4. Ejecutar las suites completas en el mismo commit que se revisará. Guardar los comandos exactos, salida, conteos, duración, cobertura por métrica y exclusiones. El objetivo propuesto es 80% de backend. Una omisión de casos críticos impide la aceptación aunque se alcance el porcentaje.

## Aislamiento de MongoDB

- Preferir una instancia efímera que pertenezca al ejecutor de pruebas y un nombre único por ejecución o worker. Usar fixtures ficticios con correo reservado para ejemplos, dos clientes, dos técnicos, un administrador aprovisionado por fixture y catálogo activo e inactivo.
- Exigir modo de pruebas y configuración explícita para conexión y limpieza. Ajustar el nombre de la variable de pruebas a la configuración acordada con Antigravity. Fallar antes de conectar si falta la configuración o si apunta al entorno de aplicación.
- Crear la conexión de pruebas desde la instancia aislada controlada por el ejecutor. Antes de cualquier limpieza verificar en esa misma conexión la identidad de la instancia, el nombre exacto generado para la ejecución y que difiera de la configuración de desarrollo y producción conocida. Un prefijo por sí solo es insuficiente. La opción preferida es cerrar y descartar la instancia propia.
- Preparar fixtures por caso o por worker, esperar los índices antes de probar unicidad y cerrar conexiones al terminar. Para persistencia reiniciar solo la aplicación o su conexión y conservar la instancia. Para fallos de conexión usar una instancia de pruebas y tiempos acotados. Evitar tareas de limpieza de datos compartidos.
- Montar dobles del proveedor sin red. Comparar la llamada saliente, el resultado HTTP y la ausencia de mutaciones o datos personales en logs. Cualquier prueba real requiere credenciales del proyecto, autorización y confirmación de modelo, cuota, facturación y tratamiento de datos.

## Grupos de casos API

| Grupo | Datos y comprobaciones |
| --- | --- |
| AUTH | Registrar CLIENT y TECHNICIAN con consentimiento. Revisar unicidad con equivalentes normalizados y dos altas concurrentes. Verificar hash mediante test interno y proyección en API. Probar credencial válida y fallida, atributos de cookie, sesión ausente, expirada y revocada, logout seguido de reuso de la misma sesión de fixture y usuario desactivado con sesión previa. Comprobar rol y titularidad en cada ruta protegida. |
| PROFILE | Consultar y editar perfil propio y configuración del técnico. Aceptar especialidades activas válidas. Validar tipo, localidad, experiencia y disponibilidad. Verificar que la operación preserve datos de terceros y propiedades protegidas. |
| CAT y TECH | Comparar listas con fixtures activos, inactivos y perfiles elegibles. Verificar relaciones de servicio y filtros de especialidad, departamento y municipio. Probar parámetros inválidos, combinaciones geográficas inconsistentes, perfil inexistente y proyección pública. Mantener el resultado de casos ambiguos asociado a su decisión contractual. |
| REQ | Crear con referencias existentes y compatibles y comprobar PENDING y el historial de creación. Probar cada referencia inexistente, inactiva, no disponible o incompatible, según proceda. Listar y consultar desde cliente titular, técnico asignado, terceros y ADMIN autorizado. Comprobar cada proyección sin reusar la respuesta del propietario al evaluar la del técnico. |
| STATE | Probar PENDING a ACCEPTED, REJECTED o CANCELLED, ACCEPTED a IN_PROGRESS o CANCELLED e IN_PROGRESS a COMPLETED. Cruzar las transiciones con actor, estado previo y destino. Comprobar estados terminales, ejecución de trabajo aceptado tras cambiar disponibilidad y una carrera entre aceptación y cancelación que observe el mismo PENDING antes de actualizar. Sincronizar esa precondición en la prueba. Una operación gana, la otra devuelve 409 y se registra una sola transición con actor y fecha. Probar aparte que una cancelación posterior a una aceptación ya observada sí se permite. |
| PRIV | Comprobar dirección para cliente titular y administrador autorizado. Para el técnico asignado, verificar lista, detalle y respuesta de cambio de estado antes de aceptar, tras aceptar, en REJECTED y en CANCELLED con y sin ACCEPTED en historial. Probar proyecciones públicas de técnicos y reseñas, errores y logs mediante fixtures. |
| REVIEW | Crear una valoración tras COMPLETED como cliente titular. Verificar límites 1 y 5, rechazar 0, 6 y fracciones, otros actores y estados. Enviar dos creaciones simultáneas de una sola reseña y comprobar un único registro. Confirmar que la lectura pública proyecte únicamente los campos autorizados. |
| ADMIN | Crear, editar y desactivar categorías y servicios, gestionar usuarios y verificar indicadores y solicitudes desde fixtures. Rechazar rol incorrecto, referencia inválida, slug duplicado y desactivación del último ADMIN activo. Probar competencia entre dos desactivaciones y comprobar que sigue existiendo un administrador activo. Conservar históricos. |
| DB, HTTP y OPS | Confirmar seed repetible, índices esperados, persistencia tras reinicio y comprobación de salud ante fallo de MongoDB. Validar respuestas y errores contra OpenAPI según operación. Medir p95 <2 s con 20 usuarios concurrentes en rutas REST ordinarias con la IA excluida, cuando exista un entorno representativo autorizado. |

## Regresión Gemini

Todos los casos API parten de un cliente activo autenticado, salvo los casos AUTH. Esperar que la recomendación sea orientativa y que elegir otra categoría siga siendo posible. La confirmación y la experiencia de selección manual se cubren también en Sprint 3.

| Caso | Entrada o condición | Resultado esperado |
| --- | --- | --- |
| AI-01 | Fuga sintética clara, categoría plomería activa, doble con salida válida | 200 con el ID de plomería, explicación segura y respuesta válida. Verificar catálogo activo y ausencia de efectos sobre solicitudes. |
| AI-02 | Vacío, espacios, menos de 10 o más de 1000 caracteres, tipo ajeno o propiedades adicionales | 400 para entrada inválida y cero llamadas al proveedor. Cubrir límites inclusivos 10 y 1000 con texto válido. Precisar normalización bajo OAS-11. |
| AI-03 | Descripción ambigua y doble que solicita aclaración | 200 con categoría nula y alternativa manual. Cubrir inconsistencia entre categoría elegida y necesidad de aclaración según OAS-08. |
| AI-04 | Doble devuelve un ID inexistente | 200 con categoría nula. El ID y contenido crudo del proveedor quedan fuera de la respuesta. |
| AI-05 | Doble devuelve categoría desactivada o ésta se desactiva durante la recomendación | Resultado manual. El catálogo activo rige la validez al entregar la recomendación. |
| AI-06 | JSON inválido, campos omitidos o adicionales, tipo incorrecto o respuesta vacía/bloqueada | 200 con resultado manual controlado y sin errores internos en respuesta o logs. |
| AI-07 | Doble bloqueado antes y después del límite, incluyendo demora previa simulada | Resolver dentro del presupuesto total de 15 s y activar selección manual al vencer. Usar reloj controlado y verificar que una respuesta tardía no cambie el resultado. |
| AI-08 | Excepción o respuesta de fallo del proveedor | 200 con resultado manual y código interno de diagnóstico seguro si existe telemetría. |
| AI-09 | Cuota agotada en el proveedor y límite local alcanzado, en escenarios independientes | El proveedor agotado produce salida manual 200. El límite de FixGo produce 429 con Error y sin invocar al proveedor en la solicitud limitada. |
| AI-10 | Proveedor no disponible o integración inhabilitada por falta de configuración en un entorno que arranca | Resultado manual ante indisponibilidad. Confirmar con Antigravity la política de arranque y ejecutar únicamente la rama que corresponda a la configuración acordada. |
| AI-11 | Texto sintético que intenta cambiar la tarea o activar una acción y doble que devuelve contenido fuera de dominio | La entrada se trata como texto. Verificar ausencia de herramientas y efectos, descarte de salida no admitida y explicación segura sin eco de texto, secretos o datos personales. |
| AI-12 | Elegir manualmente una categoría activa tras fallback o corregir una recomendación válida | El catálogo sigue disponible. POST /requests requiere una acción independiente del cliente y valida el servicio elegido. Confirmar el recorrido de interfaz en Sprint 3. |
| AI-13 | Fixture con correo, teléfono y dirección ficticios detectables | Verificar el texto minimizado en el doble y ausencia de datos personales en logs. Confirmar que no viajen identidad de cuenta, cookies ni dirección de la solicitud. |
| AI-14 | Catálogo activo vacío | Respuesta manual. Verificar que el servicio evite la llamada innecesaria al proveedor. |

## Validación de contrato

Para cada operación ejecutada, validar ruta, método, código, tipo de contenido, cuerpo y headers especificados. Usar un validador consciente de OpenAPI 3.0 y validar formatos y referencias tras resolver aliases YAML. Comprobar por separado reglas de propiedad, relaciones, historial y proyección condicional que el esquema actual permite representar sin exigir. Probar que el validador detecte casos con código, tipo o campo inesperado. Registrar los estados de prueba y las discrepancias vinculadas a la [revisión](API_CONTRACT_REVIEW.md).
