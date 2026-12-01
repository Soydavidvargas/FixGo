# Backlog y Estado de Sprints — FixGo

Actualizado tras la revisión independiente del candidato integrado en `develop`.

---

## Sprint 1 — Especificación y Diseño (`COMPLETADO`)

| ID | Alcance | Estado |
|---|---|---|
| `PB-01` – `PB-05` | SRS v1.0, TRD v1.0, Mockups v2.0, `DESIGN.md` y contrato inicial `openapi.yaml` | **COMPLETADO** |

---

## Sprint 2 — Backend, Persistencia y Lógica de Negocio (`ACEPTACIÓN CONDICIONAL RECOMENDADA`)

| ID | Alcance / Requisitos | Estado | Evidencia / Condición |
|---|---|---|---|
| `PB-06` | Infraestructura Express/TS, MongoDB, logs, `Error` OpenAPI, salud y seed (`RNF-009`, `RNF-011`, `RNF-014`, `RNF-015`) | **COMPLETADO Y VERIFICADO** | Persistencia real MongoDB probada tras reconexión; seed idempotente (3 categorías, 12 servicios). |
| `PB-07` | Autenticación JWT HttpOnly, sesiones revocables, bcrypt, roles, consentimiento y rate limit (`RF-001..RF-003`, `RF-023`, `RNF-001`, `RNF-003`, `RNF-004`, `RN-001..RN-003`, `RN-015`) | **COMPLETADO Y VERIFICADO** | Registro normalizado, bloqueo de alta `ADMIN`, revocación por `jti` y usuario inactivo. |
| `PB-08` | Perfiles, catálogo activo y búsqueda por DIVIPOLA (`RF-004..RF-009`, `RN-014`) | **COMPLETADO Y VERIFICADO** | Catálogo oficial DANE DIVIPOLA de `1.122` municipios (`33` departamentos) en `divipola.data.ts`. |
| `PB-09` + API `PB-17` + Admin | Solicitudes, máquina de estados atómica, privacidad de dirección, reseñas y administración (`RF-013..RF-022`, `RF-024`, `RN-004..RN-010`, `RN-012`, `RN-013`, `SEC-07`) | **COMPLETADO Y VERIFICADO** | MongoDB rechaza escrituras administrativas obsoletas y conserva al último administrador activo. |
| `PB-10` | Endpoint `POST /api/v1/recommendations`, minimización PII, timeout 15 s y modo manual (`RF-010`, `RNF-008`, `GEMINI_ENABLED=false`) | **COMPLETADO EN MODO MANUAL / PARCIAL EN IA REAL** | Opera sin clave API (`GEMINI_ENABLED=false`, `0` llamadas externas) con `gemini.provider.ts` conservado. `RF-011` (piloto real) pendiente de clave y cuota del propietario. |
| `PB-11` | Validación integral de contrato `openapi.yaml` UTF-8 (`29` operaciones, `13` rutas `413`), pruebas y seguridad (`RNF-012`, `SEC-05`, `SEC-09`, `OAS-15`) | **COMPLETADO Y VERIFICADO** | 113 pruebas aprobadas en 18 archivos con MongoDB aislado. Swagger está deshabilitado por defecto en producción. |

### Dependencias externas que condicionan el cierre definitivo de IA y seguridad operativa
- **`RNF-005` / `SEC-08` (`BLOQUEADO`)**: pendiente que el Product Owner confirme la revocación de la clave expuesta anteriormente e inyecte una nueva clave privada Gemini en entorno controlado.
- **`RF-011` (`PARCIAL`)**: `GEMINI_ENABLED` permanece en `false`; el piloto real controlado se ejecutará únicamente tras disponer de clave válida, cuota autorizada y aprobación explícita.

---

## Sprint 3 — Interfaz Frontend Web (`ACEPTACIÓN TÉCNICA CONDICIONAL`)

El frontend React/Vite/TypeScript y los recorridos de los tres roles están integrados. La evidencia, la trazabilidad y los puntos pendientes constan en el [acta técnica](qa/SPRINT3_TECHNICAL_ACCEPTANCE.md).

| ID | Alcance y requisitos trasladados |
|---|---|
| `PB-12` – `PB-17` | Flujo completo cliente, técnico y administrador siguiendo `DESIGN.md` y mockups (`GET /categories`, solicitudes, estados, reseñas, administración). |
| `RF-012` | Selector manual de categoría en interfaz tras fallback o ausencia de sugerencia IA y creación explícita de solicitud. |
| `RN-011` | Confirmación/corrección explícita de la categoría sugerida por el cliente en la UI antes de enviar `POST /requests`. |
| `RNF-006` | Diseño responsive funcional a `360 px` sin desbordes ni controles inaccesibles. |
| `RNF-010` (base UI) | Estructura semántica, foco visible, etiquetas y contraste base WCAG 2.2 AA en componentes de interfaz. |

---

## Sprint 4 — Rendimiento, Despliegue y Seguridad Operativa (`TRASLADADO / NO INICIADO`)

| ID | Alcance y requisitos trasladados |
|---|---|
| `PB-18` | Pruebas de rendimiento y carga (`RNF-007`: `p95 < 2 s` con `20` usuarios concurrentes en endpoints REST excluyendo IA) y pruebas E2E integrales. |
| `PB-19` | Auditoría completa de accesibilidad `WCAG 2.2 AA` (`RNF-010`) sobre los recorridos de usuario implementados en Sprint 3. |
| `PB-20` | Despliegue con TLS/HTTPS real y proxy mismo origen (`RNF-002`: verificación operativa de cookies `Secure`, `HttpOnly`, `SameSite=Lax` y política sin TLS), revisión operativa/legal de privacidad y retención de datos (`RNF-013`), y piloto real de Gemini (`RF-011` + `RNF-005`) si no se cerró previamente con clave autorizada. |
