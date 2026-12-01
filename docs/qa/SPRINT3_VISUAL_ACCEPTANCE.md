# Informe de Auditoría Visual, Responsive y Accesibilidad — Sprint 3 (`SPRINT3_VISUAL_ACCEPTANCE`)

- **Fecha**: 2026-12-01
- **Rama auditada**: `sprint3/frontend-ui` (sincronizada con `develop@4a36371` / código funcional `5f63bc4`, preservando la integración de `sprint3/frontend-integration@658cfb9` y los ajustes visuales `659ad4f`)
- **Referencia de diseño**: `docs/DESIGN.md` y catálogo oficial de 26 mockups `docs/FixGo_Mockups_v2.0.pdf` (`FXG-UX-001`)
- **Entorno de auditoría en vivo**: Chrome headless vía CDP conectado al build real (`frontend/dist` + `backend/dist/app.js`), MongoDB efímero local (`127.0.0.1:27017`) y `GEMINI_ENABLED=false` (cero solicitudes externas).
- **Dictamen visual**: **ACEPTADO PARA REVISIÓN E INTEGRACIÓN POR CODEX** (sujeto a las acotaciones de accesibilidad con lector de pantalla indicadas en la sección 4).

---

## 1. Resumen Ejecutivo

Se ejecutó una auditoría visual, responsive y de accesibilidad sobre las **19 rutas reales implementadas** (que materializan las **26 interfaces** aprobadas en `docs/FixGo_Mockups_v2.0.pdf`, agrupando variantes móvil/escritorio y pasos de flujo cuando corresponde), evaluando cada ruta en **5 resoluciones**: `360 px`, `390 px`, `768 px`, `1024 px` y `1440 px` (**95 evaluaciones** DOM/layout/a11y en Chrome real) y generando **36 capturas PNG reales** en `docs/qa/visual-evidence/`.

Durante la primera corrida en navegador se detectaron **4 hallazgos puntuales** (desbordamiento horizontal a `360/390 px` en `TechnicianCard` dentro de `/services`, ausencia de `<h1>` semántico en las dos vistas de detalle de solicitud y `NotFoundPage`, etiquetas `aria-labelledby` explícitas faltantes en controles Radix `Checkbox`/`Switch`, y backticks literales en un texto de `AdminDashboardPage`). Todos fueron corregidos directamente en las vistas sin alterar hooks, servicios API ni backend, verificando **0 hallazgos** y **0 desbordamientos horizontales** en la re-ejecución posterior.

---

## 2. Matriz Completa de las 26 Interfaces de Google Stitch (`FXG-UX-001`)

| # | Mockup de referencia | Nombre en implementación | Ruta | Rol | Estado | Fidelidad visual vs. Stitch & `DESIGN.md` | Responsive (`360/390/768/1024/1440`) | Accesibilidad | Hallazgos / Notas de alcance MVP |
|---|---|---|---|---|---|---|---|---|---|
| 01 | `01 / admin categorías y catálogo de servicios` | `AdminCatalogPage` | `/admin/catalog` | `ADMIN` | Implementada | Alta: tabs Categorías/Servicios, modales crear/editar, activación lógica y badges de estado. | Sin desbordamiento (`0 px`) | `h1`, `<main>`, diálogos Radix, `aria-labelledby` en `Switch` | Excluye tarifas COP y conteo de certificados (fuera de alcance MVP). |
| 02 | `02 / admin dashboard operativo e indicadores` | `AdminDashboardPage` | `/admin` | `ADMIN` | Implementada | Alta: 4 tarjetas KPI reales (`StatCard`) y accesos directos modulares. | Sin desbordamiento (`0 px`) | `h1`, `<main>`, contraste primario `6.68:1` | Corregido texto con backticks literales; excluye telemetría satelital/gráficas no respaldadas. |
| 03 | `03 / admin gestión de usuarios y técnicos` | `AdminUsersPage` | `/admin/users` | `ADMIN` | Implementada | Alta: filtros rol/estado, tabla en escritorio, tarjetas en móvil y `ConfirmDialog` de desactivación. | Sin desbordamiento (`0 px`) | `h1`, `<main>`, advertencia explícita `SEC-07` | Mantiene registros históricos intactos; sin eliminación física. |
| 04 | `04 / admin supervisión de solicitudes` | `AdminRequestsPage` | `/admin/requests` | `ADMIN` | Implementada | Alta: filtros por estado/categoría, badges semánticos y despliegue de `RequestStatusTimeline`. | Sin desbordamiento (`0 px`) | `h1`, `aria-expanded` en historial, paginación | Solo supervisión; excluye mapa satelital y reasignación automática. |
| 05 | `05 / agendar servicio` | `NewRequestPage` (sección 4 confirmación) | `/client/requests/new` | `CLIENT` | Implementada (integrada en flujo guiado) | Alta: resumen de categoría, servicio, técnico, municipio y botón de confirmación. | Sin desbordamiento (`0 px`) | `h1`, `<dl>` semántico, confirmación de envío | Eliminados custodia, PSE/Wompi/Nequi, franjas de pago y pólizas por alcance MVP. |
| 06 | `06 / brand logo` | `BrandLogo` | Transversal (`PublicLayout`, `DashboardLayout`) | Público / Todos | Implementada | Exacta: isotipo teal con check redondeado y tipografía `fixgo.`. | Adapta tamaño `sm`/`md` sin cortes | Enlace accesible a `/` | Se conservan identidad y contraste `#00685f`. |
| 07 | `07 / dashboard cliente inicio` | `ClientDashboardPage` | `/client` | `CLIENT` | Implementada | Alta: bienvenida, accesos manuales a categorías activas, KPI reales y solicitudes recientes. | Sin desbordamiento (`0 px`) | `h1` `"Panel del cliente"`, `<main>` | Sin caja IA activa mientras `GEMINI_ENABLED=false`; muestra `—` si aún carga. |
| 08 | `08 / detalle de solicitud y calificación` | `ClientRequestDetailPage` | `/client/requests/:id` | `CLIENT` | Implementada | Alta: estado, ubicación, `RequestStatusTimeline`, cancelación previa a inicio y estrellas `1–5`. | Sin desbordamiento (`0 px`) | Corregido `<h1>`; `role="radiogroup"` estrellas | Excluye galería de fotos antes/después (no en OpenAPI MVP). |
| 09 | `09 / iniciar sesión escritorio` | `LoginPage` | `/login` | Público | Implementada | Alta: layout 2 columnas en escritorio, card informativa Ley 1581 y formulario limpio. | Sin desbordamiento (`0 px`) | `h1`, `role="alert"` en error, toggle contraseña | Sesión HttpOnly real; sin botones de login social. |
| 10 | `10 / iniciar sesión móvil` | `LoginPage` (breakpoint móvil) | `/login` | Público | Implementada (responsive unificada) | Alta: apilamiento vertical claro en `360/390 px` y alertas visibles. | Sin desbordamiento (`0 px`) | Teclado, `aria-invalid`, mensajes en vivo | Comparte componente `LoginPage` adaptable a móvil/escritorio. |
| 11 | `11 / inicio y servicios` | `ServicesCatalogPage` | `/services` | Público | Implementada | Alta: chips de categorías activas, tarjetas de servicios y listado de técnicos. | Corregido desbordamiento `360/390 px` en `TechnicianCard` | `h1`, `aria-pressed` en chips, `EmptyState` | Eliminados precios COP, chat/llamada y garantías no verificadas. |
| 12 | `12 / mi perfil de cliente` | `ClientProfilePage` | `/client/profile` | `CLIENT` | Implementada | Alta: resumen de cuenta/estado y formulario editable de nombre (`PATCH /me`). | Sin desbordamiento (`0 px`) | `h1`, validación Zod, confirmación `role="status"` | Eliminados pólizas, teléfono no persistido y soporte 24/7 no acreditado. |
| 13 | `13 / mis solicitudes historial` | `ClientRequestsPage` | `/client/requests` | `CLIENT` | Implementada | Alta: filtros por estado, tarjetas de resumen paginadas y estados vacíos. | Sin desbordamiento (`0 px`) | `h1`, `aria-pressed`, `PaginationControls` | Consulta restringida a solicitudes propias del cliente. |
| 14 | `14 / perfil público del técnico` | `TechnicianPublicProfilePage` | `/technicians/:id` | Público | Implementada | Alta: disponibilidad, cobertura DIVIPOLA, experiencia, bio, reseñas visibles y CTA. | Sin desbordamiento (`0 px`) | `h1`, `RatingStars` con `aria-label` | Sin métricas inventadas ni credenciales no verificadas; maneja perfil parcial. |
| 15 | `15 / registro y confirmación móvil` | `RegisterPage` (móvil) | `/register` | Público | Implementada (responsive unificada) | Alta: selector Cliente/Técnico, validaciones visuales y consentimiento Ley 1581. | Sin desbordamiento (`0 px`) | Corregido `aria-labelledby` en `Checkbox` | Sin confirmación obligatoria por correo; rol `ADMIN` excluido. |
| 16 | `16 / registro y validación escritorio` | `RegisterPage` (escritorio) | `/register` | Público | Implementada | Alta: formulario principal + bloque lateral de respaldo informativo. | Sin desbordamiento (`0 px`) | `h1`, `aria-invalid`, alertas `role="alert"` | Mantiene paridad visual sin cifras no acreditadas. |
| 17 | `17 / sistema de componentes ui` | `components/ui/*`, `domain/*`, `globals.css` | Transversal | Todos | Implementada | Alta: tokens `DESIGN.md` (`#00685f`, `#008378`, `#f9f9ff`, `#141c2b`, `Plus Jakarta Sans`). | Base fluida `360 px`–`1440 px` | `focus-visible`, `prefers-reduced-motion`, contraste | Implementado en código reusable (`Button`, `Card`, `Badge`, `Dialog`, etc.). |
| 18 | `18 / solicitar servicio pasos 1 y 2` | `NewRequestPage` (secciones 1–2) | `/client/requests/new` | `CLIENT` | Implementada | Alta: selección manual de categoría, servicio compatible, descripción con contador y DIVIPOLA. | Sin desbordamiento (`0 px`) | `<Label>`, `aria-invalid`, contador visible | Selección manual completa por `GEMINI_ENABLED=false`. |
| 19 | `19 / solicitar servicio pasos 3 y 4` | `NewRequestPage` (secciones 3–4) | `/client/requests/new` | `CLIENT` | Implementada | Alta: radiogroup de técnicos compatibles, aviso de privacidad de dirección y confirmación. | Sin desbordamiento (`0 px`) | `role="radiogroup"`, `aria-checked`, confirmación | Se omite pasarela de pago/custodia según alcance aprobado. |
| 20 | `20 / técnico app móvil operativa` | `DashboardLayout` + `TechnicianDashboardPage` (móvil) | `/technician` | `TECHNICIAN` | Implementada (web responsive) | Alta: barra inferior móvil, switch de disponibilidad, pendientes y reseñas. | Sin desbordamiento (`0 px`) | Navegación móvil inferior, `aria-labelledby` en `Switch` | Web responsive sin app nativa, tarifas dinámicas ni GPS. |
| 21 | `21 / técnico dashboard operativo e inicio` | `TechnicianDashboardPage` | `/technician` | `TECHNICIAN` | Implementada | Alta: switch disponibilidad, alerta perfil incompleto, KPI reales, pendientes y reseñas. | Sin desbordamiento (`0 px`) | `h1`, `Switch` accesible, contraste `6.68:1` | Eliminados ingresos COP y métricas sintéticas. |
| 22 | `22 / técnico detalle y ejecución de trabajo` | `TechnicianRequestDetailPage` | `/technician/requests/:id` | `TECHNICIAN` | Implementada | Alta: timeline, protección de dirección antes de aceptar, acciones atómicas y `ConfirmDialog`. | Sin desbordamiento (`0 px`) | Corregido `<h1>`; diálogos accesibles | Dirección oculta en `PENDING`/`REJECTED` y visible en `ACCEPTED`+. Sin GPS/chat/firma. |
| 23 | `23 / técnico edición de perfil profesional` | `TechnicianProfilePage` | `/technician/profile` | `TECHNICIAN` | Implementada | Alta: checkboxes de especialidades activas, `DivipolaSelector`, experiencia, bio y disponibilidad. | Sin desbordamiento (`0 px`) | `h1`, corregido `aria-labelledby` en `Checkbox` y `Switch` | Sin validación RUNT/antecedentes automática (fuera de MVP). |
| 24 | `24 / técnico solicitudes recibidas` | `TechnicianRequestsPage` | `/technician/requests` | `TECHNICIAN` | Implementada | Alta: filtros Pendientes/Aceptadas/En progreso/Historial y tarjetas accionables paginadas. | Sin desbordamiento (`0 px`) | `h1` `"Solicitudes recibidas"`, `PaginationControls` | Muestra exclusivamente órdenes asignadas al técnico autenticado. |
| 25 | `25 / técnicos verificados` | `ServicesCatalogPage` (sección técnicos + filtro DIVIPOLA) | `/services` | Público | Implementada | Alta: `DivipolaSelector` por departamento/municipio y grilla de `TechnicianCard`. | Sin desbordamiento (`0 px`) tras corrección | `Select` etiquetados, reinicio de municipio al cambiar depto | No afirma verificación de antecedentes ni muestra tarifas ficticias. |
| 26 | `26 / tu hogar en buenas manos landing page` | `LandingPage` | `/` | Público | Implementada | Alta: hero + buscador manual, 3 categorías, guía Cómo funciona y CTA registro. | Sin desbordamiento (`0 px`) | `h1`, contraste `16.27:1` en cuerpo/títulos, skip link | Eliminadas garantías monetarias, cifras de marketing y pólizas no acreditadas. |

*Nota adicional*: La ruta fallback `*` (`NotFoundPage`) también fue auditada en los 5 viewports y corregida para exponer `<h1>` (`headingAs="h1"` en `EmptyState`).

---

## 3. Hallazgos Encontrados y Correcciones Aplicadas

1. **Desbordamiento horizontal en `/services` (`360 px` y `390 px`, `bodyScrollW: 395 px`)**:
   - **Causa raíz**: En [TechnicianCard.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/components/domain/TechnicianCard.tsx), la cabecera de la tarjeta usaba `flex items-start justify-between gap-3` con `<Badge className="shrink-0">Perfil por completar</Badge>` sin `flex-wrap` ni `min-w-0` sobre el contenedor de tarjeta ni sobre los ítems de la grilla en [ServicesCatalogPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/public/ServicesCatalogPage.tsx).
   - **Corrección**: Añadido `min-w-0` en `<Card>` de `TechnicianCard` y `[&>*]:min-w-0` en la grilla de técnicos, más `flex-wrap gap-2.5` + `min-w-0 flex-1` en la cabecera de la tarjeta. Verificado `scrollW === innerW` en `360 px` y `390 px`.
2. **Ausencia de `<h1>` semántico en 3 rutas (`/client/requests/:id`, `/technician/requests/:id`, `/ruta-inexistente`)**:
   - **Causa raíz**: `CardTitle` y `EmptyState` renderizaban `<h3>`.
   - **Corrección**: Se añadió la propiedad opcional `headingAs?: 'h1' | 'h2' | 'h3'` en [EmptyState.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/components/domain/EmptyState.tsx) utilizada por [NotFoundPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/NotFoundPage.tsx), y se promovió el título principal de [ClientRequestDetailPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/client/ClientRequestDetailPage.tsx) y [TechnicianRequestDetailPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/technician/TechnicianRequestDetailPage.tsx) a `<h1>`.
3. **Etiquetado accesible explícito en `Checkbox` y `Switch` Radix**:
   - **Corrección**: Se agregaron atributos `aria-labelledby` vinculados a sus `<Label>` correspondientes en [RegisterPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/public/RegisterPage.tsx), [TechnicianDashboardPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/technician/TechnicianDashboardPage.tsx), [TechnicianProfilePage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/technician/TechnicianProfilePage.tsx) y [AdminCatalogPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/admin/AdminCatalogPage.tsx).
4. **Texto técnico con backticks literales en UI**:
   - **Corrección**: En [AdminDashboardPage.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/frontend/src/pages/admin/AdminDashboardPage.tsx) se removieron los backticks literales `` (`GET /admin/metrics`) `` de la nota al pie de los KPI.

---

## 4. Resultados Responsive, Accesibilidad y UX

- **Responsive (`360 px`, `390 px`, `768 px`, `1024 px`, `1440 px`)**: Tras las correcciones, las **95 combinaciones ruta × viewport** cerraron con `overflowX: false`, sin recortes de menús ni solapamientos.
- **Accesibilidad (observada en Chrome CDP)**:
  - **0** controles interactivos visibles sin nombre accesible en la corrida final.
  - **0** imágenes sin atributo `alt`.
  - Landmark `<main>`, enlace de salto `#main-content` y `<h1>` presentes en todas las rutas auditadas.
  - Contraste medido en navegador real: botones primarios `#00685f` / `#ffffff` = **6.68:1** (≥ 4.5:1); texto principal `#141c2b` sobre `#f9f9ff` = **16.27:1** (≥ 4.5:1).
  - Regla `@media (prefers-reduced-motion: reduce)` activa en la hoja CSS compilada.
  - **Límite declarado**: No se ejecutó auditoría manual con lectores de pantalla externos (NVDA/JAWS/VoiceOver) ni prueba automatizada completa de `axe-core`; por tanto, no se declara certificación WCAG 2.2 AA total sin esa verificación complementaria.
- **Experiencia de usuario real (Express + MongoDB efímero, `GEMINI_ENABLED=false`)**:
  - Acceso no autenticado a `/client` redirige a `/login`.
  - Credenciales inválidas muestran alerta `role="alert"` sin abandonar `/login`.
  - Cliente intentando `/admin` es redirigido a `/client`.
  - `/client/requests/new` opera íntegramente con selección manual y **0** peticiones externas a Gemini (`externalRequests = []`).
  - Técnico en detalle de solicitud `PENDING` mantiene oculta la dirección exacta; en estado `ACCEPTED` la muestra correctamente.

---

## 5. Evidencias Visuales (Capturas Reales en Navegador)

Directorio [visual-evidence](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-ui/docs/qa/visual-evidence) (`36` archivos PNG, pares `*-1440.png` y `*-360.png`):

- **Público / Auth**: `01-public-landing-{360,1440}.png`, `02-public-services-{360,1440}.png`, `03-public-tech-profile-{360,1440}.png`, `04-public-login-{360,1440}.png`, `05-public-register-{360,1440}.png`.
- **Cliente**: `06-client-dashboard-{360,1440}.png`, `07-client-profile-{360,1440}.png`, `08-client-requests-{360,1440}.png`, `09-client-new-request-{360,1440}.png`, `10-client-request-detail-{360,1440}.png`.
- **Técnico**: `11-tech-dashboard-{360,1440}.png`, `12-tech-profile-{360,1440}.png`, `13-tech-requests-{360,1440}.png`, `14-tech-detail-pending-{360,1440}.png`, `15-tech-detail-accepted-{360,1440}.png`.
- **Administración**: `16-admin-dashboard-{360,1440}.png`, `17-admin-users-{360,1440}.png`, `18-admin-catalog-{360,1440}.png`, `19-admin-requests-{360,1440}.png`.
