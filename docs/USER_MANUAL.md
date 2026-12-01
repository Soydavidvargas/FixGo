# Manual de Usuario — FixGo

FixGo es una plataforma web responsive para conectar clientes en Colombia con técnicos de servicios domiciliarios (**Electricidad**, **Plomería** y **Mantenimiento**) con trazabilidad de estados, privacidad de dirección hasta la aceptación y administración operativa sin eliminación física de históricos.

> **Modo de operación actual (Selección Manual)**: El asistente por IA (**Gemini**) permanece **deshabilitado** (`GEMINI_ENABLED=false`). Todo el flujo de selección de categoría, servicio compatible y técnico disponible funciona de forma directa, manual y completa desde la interfaz.

---

## 1. Guía para Visitantes (Módulo Público)

### 1.1 Página principal (`/`)
- Presenta la propuesta de FixGo, un buscador inicial que redirige al catálogo (`/services?q=...`), las tres categorías activas del sistema y la guía en tres pasos (*Cómo funciona*).
- Evidencia de navegador: [Escritorio 1440 px](qa/visual-evidence/01-public-landing-1440.png) · [Móvil 360 px](qa/visual-evidence/01-public-landing-360.png).

### 1.2 Catálogo de servicios y técnicos (`/services`)
- Permite filtrar por **categoría** (chips superiores) y por ubicación geográfica colombiana **DIVIPOLA** (departamento y municipio; al cambiar el departamento, el municipio se reinicia automáticamente).
- Muestra únicamente categorías, servicios y técnicos activos registrados en el servidor, sin exponer direcciones privadas ni métricas ficticias.
- Evidencia de navegador: [Escritorio 1440 px](qa/visual-evidence/02-public-services-1440.png) · [Móvil 360 px](qa/visual-evidence/02-public-services-360.png).

### 1.3 Perfil público del técnico (`/technicians/:id`)
- Muestra nombre, estado de disponibilidad, cobertura DIVIPOLA, especialidades, experiencia declarada, presentación profesional y reseñas visibles individuales (`Reseñas mostradas`).
- Si un técnico aún no completó su perfil profesional, la vista indica `"Perfil por completar"` / `"Ubicación aún no registrada"` y deshabilita el botón de solicitud directa.
- Evidencia de navegador: [Escritorio 1440 px](qa/visual-evidence/03-public-tech-profile-1440.png) · [Móvil 360 px](qa/visual-evidence/03-public-tech-profile-360.png).

### 1.4 Registro e Inicio de Sesión (`/register`, `/login`)
- **Registro (`/register`)**: solo admite cuentas **Cliente** o **Técnico especialista** (no existe registro público de administradores). Exige contraseña segura (mínimo 8 caracteres y máximo 72 bytes UTF-8) y aceptación expresa de la Política de Tratamiento de Datos (**Ley 1581 de 2012**).
- **Inicio de sesión (`/login`)**: autentica mediante cookie `HttpOnly` revocable en el servidor (sin botones sociales) y redirige automáticamente al panel del rol correspondiente.
- Evidencias: [Login 1440 px](qa/visual-evidence/04-public-login-1440.png) · [Login 360 px](qa/visual-evidence/04-public-login-360.png) · [Registro 1440 px](qa/visual-evidence/05-public-register-1440.png) · [Registro 360 px](qa/visual-evidence/05-public-register-360.png).

---

## 2. Guía para Clientes (`/client/*`)

1. **Panel del cliente (`/client`)**: muestra el resumen real de solicitudes activas, finalizadas y totales en vista actual, accesos rápidos a categorías para iniciar solicitud manual y las últimas órdenes creadas.
   - Evidencia: [Panel cliente 1440 px](qa/visual-evidence/06-client-dashboard-1440.png) · [Móvil 360 px](qa/visual-evidence/06-client-dashboard-360.png).
2. **Mi perfil (`/client/profile`)**: consulta el estado de cuenta y actualiza el nombre visible (`PATCH /me`).
   - Evidencia: [Perfil cliente 1440 px](qa/visual-evidence/07-client-profile-1440.png) · [Móvil 360 px](qa/visual-evidence/07-client-profile-360.png).
3. **Solicitar servicio (`/client/requests/new`)**:
   - **Paso 1 (Selección manual)**: elige manualmente categoría activa, servicio compatible y describe el problema (10 a 1000 caracteres).
   - **Paso 2 (Ubicación privada)**: selecciona departamento y municipio DIVIPOLA e ingresa la dirección exacta (5 a 200 caracteres). **Tu dirección exacta solo se revela al técnico cuando acepte la solicitud.**
   - **Paso 3 (Técnico)**: selecciona un técnico disponible compatible con la categoría y ubicación.
   - **Paso 4 (Confirmación e idempotencia)**: el formulario adjunta una clave única `Idempotency-Key` por intento de envío para evitar duplicados ante fallos de red; si la respuesta es incierta, muestra el acceso directo a tu historial antes de reenviar.
   - Evidencia: [Nueva solicitud 1440 px](qa/visual-evidence/09-client-new-request-1440.png) · [Móvil 360 px](qa/visual-evidence/09-client-new-request-360.png).
4. **Historial (`/client/requests`) y Detalle (`/client/requests/:id`)**:
   - Filtra tus órdenes por estado (*Pendiente*, *Aceptada*, *En progreso*, *Finalizada*, *Cancelada*, *Rechazada*).
   - En el detalle puedes seguir el historial cronológico (`Seguimiento de estados`), **cancelar** (con diálogo de confirmación) únicamente mientras esté en `Pendiente` o `Aceptada`, y enviar una **calificación única de 1 a 5 estrellas** (con comentario opcional) cuando el servicio pase a `Finalizada`.
   - Evidencias: [Historial 1440 px](qa/visual-evidence/08-client-requests-1440.png) · [Detalle 1440 px](qa/visual-evidence/10-client-request-detail-1440.png) · [Detalle 360 px](qa/visual-evidence/10-client-request-detail-360.png).

---

## 3. Guía para Técnicos (`/technician/*`)

1. **Panel operativo (`/technician`)**: incluye interruptor rápido de **disponibilidad** (requiere tener perfil profesional completo), indicadores reales de órdenes (*Pendientes*, *En curso*, *Finalizadas*), cola pendiente y reseñas visibles recibidas.
   - Evidencia: [Panel técnico 1440 px](qa/visual-evidence/11-tech-dashboard-1440.png) · [Móvil 360 px](qa/visual-evidence/11-tech-dashboard-360.png).
2. **Perfil profesional (`/technician/profile`)**: configura al menos una especialidad activa, departamento y municipio DIVIPOLA, años de experiencia (`0–70`), presentación profesional y disponibilidad (`PUT /technicians/me`).
   - Evidencia: [Perfil técnico 1440 px](qa/visual-evidence/12-tech-profile-1440.png) · [Móvil 360 px](qa/visual-evidence/12-tech-profile-360.png).
3. **Solicitudes recibidas (`/technician/requests`)**: bandeja filtrable por *Pendientes*, *Aceptadas*, *En progreso* e *Historial*.
   - Evidencia: [Solicitudes técnico 1440 px](qa/visual-evidence/13-tech-requests-1440.png) · [Móvil 360 px](qa/visual-evidence/13-tech-requests-360.png).
4. **Detalle y ejecución de trabajo (`/technician/requests/:id`)**:
   - Mientras la solicitud está en estado **Pendiente**, la interfaz protege la privacidad del cliente y **oculta la dirección exacta**, permitiendo **Aceptar** o **Rechazar** (con confirmación).
   - Tras **Aceptar**, se revela la dirección exacta del servicio y se habilitan **Iniciar trabajo** (`IN_PROGRESS`) y **Finalizar trabajo** (`COMPLETED` con diálogo de confirmación). Un técnico marcado como no disponible aún puede completar los trabajos que ya aceptó.
   - Evidencias: [Pendiente sin dirección 1440 px](qa/visual-evidence/14-tech-detail-pending-1440.png) · [Aceptada con dirección 1440 px](qa/visual-evidence/15-tech-detail-accepted-1440.png).

---

## 4. Guía para Administradores (`/admin/*`)

1. **Panel administrativo (`/admin`)**: muestra los cuatro indicadores reales devueltos por el servidor (*Usuarios activos*, *Técnicos*, *Solicitudes pendientes*, *Solicitudes completadas*), sin métricas inventadas.
   - Evidencia: [Admin dashboard 1440 px](qa/visual-evidence/16-admin-dashboard-1440.png) · [Móvil 360 px](qa/visual-evidence/16-admin-dashboard-360.png).
2. **Gestión de usuarios (`/admin/users`)**: filtra cuentas por rol y estado, y permite activar o desactivar usuarios mediante diálogo de confirmación. Desactivar una cuenta revoca de inmediato su sesión en MongoDB; por regla de seguridad (**SEC-07**), el servidor impide desactivar al último administrador activo. No existe borrado físico.
   - Evidencia: [Usuarios admin 1440 px](qa/visual-evidence/17-admin-users-1440.png) · [Móvil 360 px](qa/visual-evidence/17-admin-users-360.png).
3. **Catálogo de categorías y servicios (`/admin/catalog`)**: crea, edita y activa/desactiva categorías (validando `slug`) y servicios asociados sin eliminar registros históricos.
   - Evidencia: [Catálogo admin 1440 px](qa/visual-evidence/18-admin-catalog-1440.png) · [Móvil 360 px](qa/visual-evidence/18-admin-catalog-360.png).
4. **Supervisión de solicitudes (`/admin/requests`)**: consulta global filtrable por estado y categoría con vista desplegable del historial de transiciones de cada orden.
   - Evidencia: [Supervisión admin 1440 px](qa/visual-evidence/19-admin-requests-1440.png) · [Móvil 360 px](qa/visual-evidence/19-admin-requests-360.png).
