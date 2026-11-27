# Auditoría de seguridad del Sprint 2

## Seguimiento de aceptación

- **SEC-07 · Media · Abierto en develop 7e7ebe0.** El rechazo secuencial de la desactivación del último ADMIN preserva cuenta y sesión. La aceptación concurrente exige verificar que persistan un ADMIN y su sesión después de reconectar MongoDB. La regresión pasó en condiciones ordinarias sobre 871eb82. La revisión detectó que el lease puede vencer durante la mutación sin impedir la escritura.
- **OAS-15 · Abierto en develop 7e7ebe0.** El límite HTTP se comprobó en una escritura real con 32.768 y 32.769 bytes UTF-8. El 413 de ejecución sigue ausente del contrato inicial. Está declarado y verificado en 871eb82. La copia del contrato en ese commit presenta texto dañado en 45 líneas.
- **SEC-08 · Alta operativa · Abierto.** La revocación de la clave anterior y su reemplazo siguen sin confirmación. La revisión local encontró cero firmas conocidas en el índice e historial. El piloto real queda pendiente por indicación del usuario.
- **SEC-04 · Control verificado.** Las nuevas comprobaciones locales confirmaron los atributos de cookie Secure, HttpOnly y SameSite=Lax al ejecutar la configuración de producción. El TLS desplegado queda como requisito de operación.

- **SEC-05 · Baja.** En 871eb82, OpenAPI JSON y Swagger se deshabilitan por defecto en producción. Control comprobado en el candidato, pendiente de integración.
- **SEC-09 · Aclarado.** El listado público de reseñas excluye requestId y clientId. Verificado por HTTP al revisar el candidato. La proyección de la base ya empleaba toReviewDto con la opción pública.

[Auditoría de aceptación](SPRINT2_ACCEPTANCE_REVIEW.md) · [Hallazgos de la integración anterior](SPRINT2_FINAL_REPORT.md).


## Evidencia histórica de preflight

CODEX-02 · 27 de noviembre de 2026 · Revisión parcial de código y diseño

Se revisaron el contrato, configuración de entorno y MongoDB, montaje Express, logs, errores, Origin, salud y el contrato local de recomendaciones de la copia descrita en el [informe de pruebas](SPRINT2_TEST_REPORT.md). La severidad es contextual para esta etapa. CRITICAL y HIGH se reservan para impactos graves respaldados por evidencia. La cobertura de control y las pruebas pendientes están en la [lista de seguridad](SECURITY_CHECKLIST.md).

## Hallazgos de la copia provisional

| ID / severidad | Archivo y evidencia | Impacto y comprobación segura | Solución y estado |
| --- | --- | --- | --- |
| SEC-01 · MEDIUM | `backend/src/middlewares/errorHandler.ts:18–19,30–40,80–85` incluye originalUrl en mensajes 404 y registra mensajes de errores inesperados. `backend/src/app.ts:40–50` usa la serialización HTTP sin una proyección propia de URL. | Parámetros o texto imprevisto pueden aparecer en respuesta o registros. Verificar primero mediante revisión de flujo y después con una marca ficticia en la ruta o excepción de un test aislado, comparando solo su presencia o ausencia. | Registrar método, identificador y ruta de plantilla o código seguro. Usar respuestas 404 genéricas y excluir query strings y mensajes de terceros de logs. Abierto. |
| SEC-02 · MEDIUM | `docker-compose.yml:5–11` publica 27017 sin dirección de enlace restringida y configura base y volumen sin credenciales en el archivo. | La configuración de desarrollo amplía la exposición de MongoDB si se inicia con publicación accesible desde el host y su red. Revisar la definición con `docker compose config -q` y constatar la política de enlace prevista, sin arrancar servicios. | Restringir el puerto a loopback para uso local o mantenerlo en la red interna. Separar la instancia de pruebas y verificar la configuración de acceso prevista. Abierto. |
| SEC-03 · MEDIUM | `backend/src/modules/recommendations/recommendations.contract.ts:115–129` devuelve la salida válida por tipo y pertenencia sin exigir coherencia con needsClarification. | Comprobado llamando al helper compilado con dos fixtures sintéticos. Devuelve categoría activa junto a true y acepta null junto a false. La primera combinación puede producir sugerencia cuando se requiere aclaración. | En el módulo de CODEX-02 normalizar a selección manual ante ambigüedad y añadir controles de coherencia. La revisión del esquema público va por OAS-08. Abierto. |
| SEC-04 · LOW | `backend/src/middlewares/originGuard.ts:4–9,20–29` compara Origin cuando llega y permite escrituras sin el header. La sesión aún no existe en esta copia. | La protección efectiva de escrituras autenticadas dependerá de cookies, métodos permitidos y política de Origin. Revisar con fixtures de origen sin header, permitido y ajeno cuando se monte la autenticación. | Acordar tratamiento de Origin ausente para escrituras de navegador y clientes explícitamente admitidos. Añadir pruebas tras PB-07. Abierto, impacto por confirmar. |
| SEC-05 · INFORMATIONAL | `backend/src/app.ts:64–69` publica OpenAPI y Swagger sin distinción de entorno. `backend/src/middlewares/errorHandler.ts:59–65` produce 413. | El inventario y errores publicados requieren decisión de operación para identificar la superficie prevista. Comparar rutas de infraestructura y documento. [OAS-15](API_CONTRACT_REVIEW.md#discrepancias-y-huecos-del-contrato). | Definir disponibilidad de Swagger por entorno y formalizar los errores de tamaño. Abierto. |
| SEC-06 · INFORMATIONAL | `backend/src/modules/recommendations/recommendations.contract.ts:23–31,119–129` permite explicación arbitraria que cumpla longitud y la devuelve al llamador. | El esquema controla forma. La seguridad semántica del texto dependerá del servicio y de la proyección, todavía ausentes. Revisar el flujo de prompts y de salida con dobles sintéticos. | Preferir explicaciones de dominio controladas y verificables, sin eco de la descripción ni texto de terceros inseguro. Pendiente de PB-10. |

## Límites de la revisión

La búsqueda selectiva de firmas conocidas de claves de API, tokens GitHub, AWS, claves privadas y URI MongoDB con credenciales produjo cero coincidencias en los textos del índice y en el backend revisado, con `git grep --cached -I -l -E` y `rg -l`. `.env` y `.env.local` aparecen ignorados y `.env.example` es el único archivo de esa familia en el índice. Quedan pendientes un escaneo completo y la auditoría actualizada de dependencias del commit que se integre.

No se observaron hallazgos CRITICAL o HIGH en la copia parcial. BOLA, IDOR, sesión revocable, autorización administrativa, asignación de propiedades, índices, carreras y tratamiento seguro por Gemini permanecen sin verificar. La revisión de adecuación al tratamiento de datos personales y a las condiciones del proveedor sigue pendiente. [Ley 1581 de 2012](https://www1.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981), [términos de Gemini](https://ai.google.dev/gemini-api/terms).
