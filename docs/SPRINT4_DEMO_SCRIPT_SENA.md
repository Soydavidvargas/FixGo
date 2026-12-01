# Guion de Sustentación Académica (SENA) — FixGo

- **Duración estimada**: 10 a 12 minutos
- **Equipo / Stack**: Monorepo npm workspaces · React 19 + Vite 8 + TypeScript + Tailwind CSS + shadcn/ui · Express + TypeScript + Mongoose + Zod · MongoDB · OpenAPI 3.0.3.
- **Documentos de soporte**: [Manual de Usuario](USER_MANUAL.md) · [Matriz 26 Interfaces y Evidencia Visual](qa/SPRINT3_VISUAL_ACCEPTANCE.md) · [Optimización Frontend](qa/SPRINT4_FRONTEND_OPTIMIZATION.md) · [Despliegue Vercel](DEPLOYMENT_VERCEL.md).

Prepara la demostración con cuentas, direcciones y solicitudes ficticias en un entorno aislado. Usa una sesión de navegador por rol y verifica el endpoint de salud antes de comenzar. [Instalación local](SPRINT4_RELEASE_RUNBOOK.md#instalación-local) · [Notas de v1.0.0](RELEASE_V1.0.0.md)

---

## 1. Apertura e Identificación del Problema (1 min)
- **Qué resuelve FixGo**: centraliza la solicitud de servicios domiciliarios en Colombia (*Electricidad*, *Plomería*, *Mantenimiento*) con trazabilidad completa de estados, cobertura geográfica DIVIPOLA y protección de la dirección exacta del hogar hasta que el técnico acepta la orden.
- **Alcance MVP**: flujo completo de registro, catálogo público, solicitudes manuales, ciclo de vida de órdenes, reseñas y administración lógica (excluyendo intencionalmente pagos en línea, chat, GPS en tiempo real y verificación automática de antecedentes).

## 2. Arquitectura, Contrato OpenAPI y Seguridad (2 min)
- **Contrato único**: `openapi.yaml` (29 operaciones verificadas en pruebas HTTP, esquema estándar de errores `{ code, message, requestId }` y límites 413/UTF-8).
- **Seguridad y privacidad clave**:
  - El navegador recibe un JWT en cookie `HttpOnly`. MongoDB conserva la sesión revocable asociada.
  - **Control de acceso por rol y propiedad** en servidor; **SEC-07** protege atómicamente al último administrador activo ante concurrencia.
  - **Privacidad de domicilio**: la dirección exacta no se expone en el catálogo público ni al técnico mientras la solicitud esté `PENDING`.
  - **Modo Manual Garantizado**: el adaptador de Gemini reside exclusivamente en servidor con timeout y fallback, permaneciendo **deshabilitado (`GEMINI_ENABLED=false`)** con selección manual completa.

## 3. Demostración en Vivo por Roles (6 min)

### A. Visitante (`/`, `/services`, `/technicians/:id`, `/register`) — 1.5 min
1. Mostrar la portada (`/`) y su diseño responsive (`360 px` y `1440 px`) fiel a los 26 mockups Stitch (`#00685f`, `#f9f9ff`, *Plus Jakarta Sans*).
2. En `/services`, filtrar por **Categoría** y **Departamento/Municipio DIVIPOLA**; abrir el perfil público de un técnico verificando reseñas visibles sin datos inventados.
3. Mostrar `/register` destacando restricción de roles (`CLIENT` / `TECHNICIAN`) y consentimiento obligatorio **Ley 1581 de 2012**.

### B. Cliente (`/client`, `/client/requests/new`, `/client/requests/:id`) — 1.5 min
1. Iniciar sesión como Cliente en `/login` y mostrar el panel (`/client`) con contadores reales.
2. Abrir `/client/requests/new` y crear una solicitud en 4 pasos (selección manual de categoría/servicio, ubicación DIVIPOLA + aviso de privacidad, selección de técnico, confirmación).
3. Explicar la **idempotencia (`Idempotency-Key`)** que evita solicitudes duplicadas ante caídas de red, y mostrar cancelación previa a inicio (`PENDING`/`ACCEPTED`) en el detalle.

### C. Técnico (`/technician`, `/technician/profile`, `/technician/requests/:id`) — 1.5 min
1. Iniciar sesión como Técnico en otro contexto/sesión y abrir la nueva solicitud en estado `PENDING`: **evidenciar que la dirección exacta aparece bloqueada/protegida**.
2. Hacer clic en **Aceptar solicitud** → la dirección exacta se desbloquea de inmediato.
3. Ejecutar **Iniciar trabajo** (`IN_PROGRESS`) → **Finalizar trabajo** (`COMPLETED`), y volver a la vista Cliente para registrar la **calificación única de 1 a 5 estrellas**.

### D. Administrador (`/admin`, `/admin/users`, `/admin/catalog`, `/admin/requests`) — 1.5 min
1. Mostrar `/admin` con los 4 indicadores reales del servidor (`activeUsers`, `technicians`, `pendingRequests`, `completedRequests`).
2. En `/admin/catalog`, mostrar activación/desactivación lógica (sin borrado físico de históricos).
3. En `/admin/users`, mostrar confirmación de desactivación con advertencia **SEC-07** y revocación inmediata de sesión en el usuario desactivado.

## 4. Calidad, Rendimiento y Preparación de Despliegue (2 min)
- **Optimización verificada**: lazy loading de rutas internas (`clientRoutes`, `technicianRoutes`, `adminRoutes`) y segmentación vendor con Rolldown, eliminando el chunk único de `630.32 kB` (entrada inicial reducida a `79.10 kB`, `-15.36 %` bytes JS iniciales en `/` y `-24.26 %` en `FCP` local).
- **Calidad y pruebas**. Suites unitarias e integración HTTP, recorrido Chromium de los tres roles, prueba de carga local del backend con 10.027 peticiones y cero errores, y matriz de 26 interfaces con 38 capturas.
- **Preparación de despliegue**: arquitectura Vercel (`/api/*` proxy HTTPS en mismo origen via `vercel.json`) → Render (Express) → MongoDB Atlas; estado pendiente honesto antes de producción pública (auditoría externa con lector de pantalla para WCAG 2.2 AA integral, prueba en staging HTTPS real y habilitación opcional futura de Gemini bajo clave privada autorizada).
