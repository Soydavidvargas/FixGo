# Manual de usuario — FixGo Premium v1.1.0

FixGo es una plataforma web responsive para conectar clientes en Colombia con técnicos de servicios domiciliarios (**Electricidad**, **Plomería** y **Mantenimiento**) con trazabilidad de estados, privacidad de dirección hasta la aceptación y administración operativa sin eliminación física de históricos.

> **Modo de operación actual (Selección Manual)**: El asistente por IA (**Gemini**) permanece **deshabilitado** (`GEMINI_ENABLED=false`). Todo el flujo de selección de categoría, servicio compatible y técnico disponible funciona de forma directa, manual y completa desde la interfaz.

---

En móvil, usa la barra inferior del panel para cambiar de sección. En escritorio, los mismos accesos están en la barra lateral. Consulta la [matriz con capturas de las 26 interfaces](qa/PREMIUM_FINAL_ACCEPTANCE.md).

## 1. Guía para Visitantes (Módulo Público)

### 1.1 Página principal (`/`)
- Presenta la propuesta de FixGo, un buscador inicial que redirige al catálogo (`/services?q=...`), las tres categorías activas del sistema y la guía en tres pasos (*Cómo funciona*).
- Evidencia de navegador: [Escritorio 1440 px](qa/premium-final-evidence/inicio-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/inicio-390.jpg).

### 1.2 Catálogo de servicios y técnicos (`/services`)
- Permite filtrar por **categoría** (chips superiores) y por ubicación geográfica colombiana **DIVIPOLA** (departamento y municipio; al cambiar el departamento, el municipio se reinicia automáticamente).
- Muestra únicamente categorías, servicios y técnicos activos registrados en el servidor, sin exponer direcciones privadas ni métricas ficticias.
- Evidencia de navegador: [Escritorio 1440 px](qa/premium-final-evidence/servicios-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/servicios-390.jpg).

### 1.3 Perfil público del técnico (`/technicians/:id`)
- Muestra nombre, estado de disponibilidad, cobertura DIVIPOLA, especialidades, experiencia declarada, presentación profesional y reseñas visibles individuales (`Reseñas mostradas`).
- Si un técnico aún no completó su perfil profesional, la vista indica `"Perfil por completar"` / `"Ubicación aún no registrada"` y deshabilita el botón de solicitud directa.
- Evidencia de navegador: [Escritorio 1440 px](qa/premium-final-evidence/perfil-publico-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/perfil-publico-390.jpg).

### 1.4 Registro e Inicio de Sesión (`/register`, `/login`)
- **Registro (`/register`)** admite cuentas **Cliente** o **Técnico especialista**. La contraseña debe tener al menos 12 caracteres y como máximo 72 bytes UTF-8. El registro exige aceptación expresa de la política de tratamiento de datos.
- **Inicio de sesión (`/login`)**: autentica mediante cookie `HttpOnly` revocable en el servidor (sin botones sociales) y redirige automáticamente al panel del rol correspondiente.
- Evidencias: [Login 1440 px](qa/premium-final-evidence/ingreso-1440.jpg) · [Login 390 px](qa/premium-final-evidence/ingreso-390.jpg) · [Registro 1440 px](qa/premium-final-evidence/registro-1440.jpg) · [Registro 390 px](qa/premium-final-evidence/registro-390.jpg).

---

## 2. Guía para Clientes (`/client/*`)

1. **Panel del cliente (`/client`)**: muestra el resumen real de solicitudes activas, finalizadas y totales en vista actual, accesos rápidos a categorías para iniciar solicitud manual y las últimas órdenes creadas.
   - Evidencia: [Panel cliente 1440 px](qa/premium-final-evidence/cliente-panel-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/cliente-panel-390.jpg).
2. **Mi perfil (`/client/profile`)**: consulta el estado de cuenta y actualiza el nombre visible (`PATCH /me`).
   - Evidencia: [Perfil cliente 1440 px](qa/premium-final-evidence/cliente-perfil-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/cliente-perfil-390.jpg).
3. **Solicitar servicio (`/client/requests/new`)**:
   - **Paso 1 (Selección manual)**: elige manualmente categoría activa, servicio compatible y describe el problema (10 a 1000 caracteres).
   - **Paso 2 (Ubicación privada)**: selecciona departamento y municipio DIVIPOLA e ingresa la dirección exacta (5 a 200 caracteres). **Tu dirección exacta solo se revela al técnico cuando acepte la solicitud.**
   - **Paso 3 (Técnico)**: selecciona un técnico disponible compatible con la categoría y ubicación.
   - **Paso 4 (Confirmación)**. Si FixGo no puede confirmar el envío, abre **Consultar historial** y comprueba si la solicitud aparece antes de iniciar otra. El API protege los reintentos que reutilizan la misma clave y el mismo contenido durante 24 horas.
   - Evidencia: [Nueva solicitud 1440 px](qa/premium-final-evidence/cliente-detalle-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/cliente-detalle-390.jpg).
4. **Historial (`/client/requests`) y Detalle (`/client/requests/:id`)**:
   - Filtra tus órdenes por estado (*Pendiente*, *Aceptada*, *En progreso*, *Finalizada*, *Cancelada*, *Rechazada*).
   - En el detalle puedes seguir el historial cronológico (`Seguimiento de estados`), **cancelar** (con diálogo de confirmación) únicamente mientras esté en `Pendiente` o `Aceptada`, y enviar una **calificación única de 1 a 5 estrellas** (con comentario opcional) cuando el servicio pase a `Finalizada`.
   - Evidencias: [Historial 1440 px](qa/premium-final-evidence/cliente-solicitud-1440.jpg) · [Detalle 1440 px](qa/premium-final-evidence/cliente-calificacion-1440.jpg) · [Detalle 390 px](qa/premium-final-evidence/cliente-calificacion-390.jpg).

---

## 3. Guía para Técnicos (`/technician/*`)

1. **Panel operativo (`/technician`)**: incluye interruptor rápido de **disponibilidad** (requiere tener perfil profesional completo), indicadores reales de órdenes (*Pendientes*, *En curso*, *Finalizadas*), cola pendiente y reseñas visibles recibidas.
   - Evidencia: [Panel técnico 1440 px](qa/premium-final-evidence/tecnico-panel-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/tecnico-panel-390.jpg).
2. **Perfil profesional (`/technician/profile`)**: configura al menos una especialidad activa, departamento y municipio DIVIPOLA, años de experiencia (`0–70`), presentación profesional y disponibilidad (`PUT /technicians/me`).
   - Evidencia: [Perfil técnico 1440 px](qa/premium-final-evidence/tecnico-perfil-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/tecnico-perfil-390.jpg).
3. **Solicitudes recibidas (`/technician/requests`)**: bandeja filtrable por *Pendientes*, *Aceptadas*, *En progreso* e *Historial*.
   - Evidencia: [Solicitudes técnico 1440 px](qa/premium-final-evidence/tecnico-solicitudes-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/tecnico-solicitudes-390.jpg).
4. **Detalle y ejecución de trabajo (`/technician/requests/:id`)**:
   - Mientras la solicitud está en estado **Pendiente**, la interfaz protege la privacidad del cliente y **oculta la dirección exacta**, permitiendo **Aceptar** o **Rechazar** (con confirmación).
   - Tras **Aceptar**, se revela la dirección exacta del servicio y se habilitan **Iniciar trabajo** (`IN_PROGRESS`) y **Finalizar trabajo** (`COMPLETED` con diálogo de confirmación). Un técnico marcado como no disponible aún puede completar los trabajos que ya aceptó.
   - Evidencias: [Pendiente sin dirección 1440 px](qa/premium-final-evidence/tecnico-detalle-1440.jpg) · [Aceptada con dirección 1440 px](qa/premium-final-evidence/tecnico-dialogo-1440.jpg).

---

## 4. Guía para Administradores (`/admin/*`)

1. **Panel administrativo (`/admin`)**: muestra los cuatro indicadores reales devueltos por el servidor (*Usuarios activos*, *Técnicos*, *Solicitudes pendientes*, *Solicitudes completadas*), sin métricas inventadas.
   - Evidencia: [Admin dashboard 1440 px](qa/premium-final-evidence/admin-inicio-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/admin-inicio-390.jpg).
2. **Gestión de usuarios (`/admin/users`)**: filtra cuentas por rol y estado, y permite activar o desactivar usuarios mediante diálogo de confirmación. Desactivar una cuenta revoca de inmediato su sesión en MongoDB; por regla de seguridad (**SEC-07**), el servidor impide desactivar al último administrador activo. No existe borrado físico.
   - Evidencia: [Usuarios admin 1440 px](qa/premium-final-evidence/admin-usuarios-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/admin-usuarios-390.jpg).
3. **Catálogo de categorías y servicios (`/admin/catalog`)**: crea, edita y activa/desactiva categorías (validando `slug`) y servicios asociados sin eliminar registros históricos.
   - Evidencia: [Catálogo admin 1440 px](qa/premium-final-evidence/admin-catalogo-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/admin-catalogo-390.jpg).
4. **Supervisión de solicitudes (`/admin/requests`)**: consulta global filtrable por estado y categoría con vista desplegable del historial de transiciones de cada orden.
   - Evidencia: [Supervisión admin 1440 px](qa/premium-final-evidence/admin-solicitudes-1440.jpg) · [Móvil 390 px](qa/premium-final-evidence/admin-solicitudes-390.jpg).
