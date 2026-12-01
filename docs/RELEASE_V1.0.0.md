# FixGo v1.0.0 · Release local

**1 de diciembre de 2026.** Versión local del MVP para demostración y operación manual. Incluye catálogo público, búsqueda por DIVIPOLA, registro de clientes y técnicos, sesiones revocables, solicitudes con historial, reseña al completar y administración de usuarios y catálogo. El técnico asignado accede a la dirección exacta después de aceptar.

## Consolidación de los cuatro sprints

| Sprint | Entrega y evidencia |
| --- | --- |
| 1 · Especificación | Base `664b3dc`. Requisitos, arquitectura, diseño visual y contrato de 29 operaciones. [SRS](FixGo_SRS_v1.0.pdf) · [TRD](FixGo_TRD_v1.0.pdf) · [Diseño](DESIGN.md) · [OpenAPI](../openapi.yaml) |
| 2 · Backend | Aceptación condicional en modo manual. Persistencia MongoDB, autorización, transiciones, dirección privada y protección del último administrador. [Acta Sprint 2](qa/SPRINT2_FINAL_ACCEPTANCE.md) |
| 3 · Frontend | Cierre condicional en `e8c12c5`. Integración de los tres roles, 26 interfaces de referencia y 38 capturas en el repositorio. [Acta Sprint 3](qa/SPRINT3_TECHNICAL_ACCEPTANCE.md) · [Evidencia visual](qa/SPRINT3_VISUAL_ACCEPTANCE.md) |
| 4 · Calidad y release | Idempotencia, protección de caché y registros, carga local, rutas diferidas, división de paquetes y configuración de Vercel pendiente de staging. Entregas integradas de Codex (`9382cfd`) y Antigravity (`615d257`). [Acta técnica](qa/SPRINT4_TECHNICAL_ACCEPTANCE.md) · [Seguridad](qa/SPRINT4_SECURITY_REVIEW.md) · [Optimización del frontend](qa/SPRINT4_FRONTEND_OPTIMIZATION.md) |

Un reintento con el mismo titular, clave y cuerpo equivalente recupera el `201` original durante 24 horas. La interfaz dirige al historial ante una respuesta incierta. Las rutas protegidas se cargan por módulo y conservan los guardas de sesión y rol.

## Verificación del release

| Comprobación | Resultado |
| --- | --- |
| `npm ci`, lint, typecheck y build de ambos workspaces | Aprobados. El build generó una entrada JavaScript de 79,10 kB minificados y paquetes separados por módulo. La cifra de entrada excluye los paquetes compartidos. |
| Regresión backend | 115/115 con MongoDB 7 efímero. Las 29 operaciones OpenAPI y las regresiones de SEC-07 pasaron. Cobertura de líneas 87,71 % y ramas 83,12 %. |
| Regresión frontend | 70/70, con cobertura de líneas 81,75 % y ramas 72,25 %. |
| Chromium | Aprobados los tres roles, vista de 360 px, dirección según estado, revocación, selección manual y recuperación de un 201 perdido sin duplicados. |
| Revisión documental | Los 54 identificadores son únicos. Se verificaron los enlaces locales de los manuales y el guion, y se cotejó el requisito de contraseña con frontend, backend y OpenAPI. |

Se conserva el ensayo local RNF-007 porque el código evaluado, el contrato y las dependencias del backend permanecen idénticos. Con 20 usuarios concurrentes hubo 10.027 solicitudes, p95 de 64,24 ms y cero errores. [Informe reproducible](qa/SPRINT4_PERFORMANCE.md)

## Limitaciones y dictamen

La [matriz de trazabilidad](qa/TRACEABILITY_MATRIX.md) tiene 48 de 54 requisitos verificados, cuatro parciales y dos bloqueados.

| Requisito | Limitación y dependencia |
| --- | --- |
| RNF-002 · Parcial | TLS, cookies, caché y guard de origen a través de Vercel/Render requieren staging con Atlas autorizado y un origen real de Render. El proxy versionado usa un dominio `.invalid` que debe reemplazarse antes de probarlo en staging. |
| RNF-010 · Parcial | Se documentaron recorrido por teclado, cierre con Escape y adaptación móvil. Falta auditoría WCAG 2.2 AA completa con teclado, contraste, foco y lector de pantalla. |
| RNF-013 · Parcial | Aviso, retención, atención de titulares y transferencias pendientes de aprobación operativa y jurídica. [Evidencia de privacidad](qa/SPRINT4_PRIVACY.md) |
| RN-011 · Parcial | La confirmación manual está verificada. Confirmar o cambiar una sugerencia real requiere habilitar el proveedor bajo autorización. |
| RF-011 · Bloqueado | Gemini continúa deshabilitado. La prueba real requiere clave nueva, cuota y autorización expresa del Product Owner. |
| RNF-005 · Bloqueado | Falta confirmar la revocación de la clave anterior y, si se autoriza Gemini, aprovisionar su reemplazo exclusivamente en backend. |

**Dictamen.** Aceptación técnica para el entorno local con selección manual. La publicación requiere aprobar las condiciones de staging, accesibilidad y privacidad indicadas arriba. El MVP excluye pagos, chat, GPS en tiempo real y verificación automática de antecedentes.

## Instalación y sustentación

- [Manual técnico y checklist Atlas, Render y Vercel](SPRINT4_RELEASE_RUNBOOK.md)
- [Manual de usuario con evidencia visual](USER_MANUAL.md)
- [Guion académico SENA con datos ficticios](SPRINT4_DEMO_SCRIPT_SENA.md)
- [Respaldo y recuperación de MongoDB](MONGODB_RECOVERY.md)
