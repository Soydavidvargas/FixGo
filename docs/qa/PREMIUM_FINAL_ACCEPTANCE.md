# FixGo Premium · Fases 2 y 3

**Rama:** `redesign/premium-ui`. **Base del rediseño integral:** `7f347ee`.
**Revisión local:** [Abrir FixGo Premium](http://127.0.0.1:5175/).

Se extendió el diseño aprobado a autenticación, cliente, técnico y administrador. El inicio conserva el retrato y la composición. El catálogo combina tarjetas ilustradas específicas por servicio con fotografía editorial en el inicio. El perfil profesional concentra identidad, ubicación, disponibilidad y solicitud sin atribuir al técnico una foto ficticia. Los paneles conservan la API, cookies HttpOnly, roles, privacidad y reglas de transición y reutilizan el mismo sistema de botones, tarjetas, estados y formularios.

## Matriz de las 26 referencias originales

La entrega incluye 64 capturas de Chromium. Se conservan la numeración y las rutas de [la matriz de Stitch](SPRINT3_VISUAL_ACCEPTANCE.md#2-matriz-completa-de-las-26-interfaces-de-google-stitch-fxg-ux-001). Algunas entradas representan anchos distintos, componentes compartidos o secciones de una misma ruta.

| ID | Interfaz | Ruta | Escritorio | Móvil | Evidencia |
| --- | --- | --- | --- | --- | --- |
| 01 | Gestión de categorías y servicios | `/admin/catalog` | [1440](premium-final-evidence/admin-catalogo-1440.jpg) | [390](premium-final-evidence/admin-catalogo-390.jpg) | Pestaña Servicios y formulario en capturas adicionales. |
| 02 | Panel administrativo | `/admin` | [1440](premium-final-evidence/admin-inicio-1440.jpg) | [390](premium-final-evidence/admin-inicio-390.jpg) | Indicadores de API y accesos. |
| 03 | Cuentas y estados | `/admin/users` | [1440](premium-final-evidence/admin-usuarios-1440.jpg) | [390](premium-final-evidence/admin-usuarios-390.jpg) | Tabla en escritorio y tarjetas en móvil. |
| 04 | Supervisión de solicitudes | `/admin/requests` | [1440](premium-final-evidence/admin-solicitudes-1440.jpg) | [390](premium-final-evidence/admin-solicitudes-390.jpg) | Estados y filtros existentes. |
| 05 | Confirmación de solicitud | `/client/requests/new` | [1440](premium-final-evidence/cliente-confirmacion-1440.jpg) | [390](premium-final-evidence/cliente-confirmacion-390.jpg) | Confirmación posterior a escritura real. |
| 06 | Marca y navegación | `Transversal` | [1440](premium-final-evidence/inicio-1440.jpg) | [390](premium-final-evidence/inicio-390.jpg) | La marca se usa también en los paneles. |
| 07 | Panel del cliente | `/client` | [1440](premium-final-evidence/cliente-panel-1440.jpg) | [390](premium-final-evidence/cliente-panel-390.jpg) | Resumen real, accesos ilustrados y dock. |
| 08 | Detalle, seguimiento y calificación | `/client/requests/:id` | [1440](premium-final-evidence/cliente-detalle-1440.jpg) | [390](premium-final-evidence/cliente-detalle-390.jpg) | Línea de tiempo y captura adicional de calificación. |
| 09 | Inicio de sesión de escritorio | `/login` | [1440](premium-final-evidence/ingreso-1440.jpg) | [390](premium-final-evidence/ingreso-390.jpg) | Composición editorial de dos columnas. |
| 10 | Inicio de sesión móvil | `/login` | [1440](premium-final-evidence/ingreso-1440.jpg) | [390](premium-final-evidence/ingreso-390.jpg) | Mismo formulario y validaciones. |
| 11 | Catálogo público | `/services` | [1440](premium-final-evidence/servicios-1440.jpg) | [390](premium-final-evidence/servicios-390.jpg) | Doce ilustraciones y búsqueda. |
| 12 | Perfil del cliente | `/client/profile` | [1440](premium-final-evidence/cliente-perfil-1440.jpg) | [390](premium-final-evidence/cliente-perfil-390.jpg) | Datos de cuenta y edición. |
| 13 | Historial del cliente | `/client/requests` | [1440](premium-final-evidence/cliente-historial-1440.jpg) | [390](premium-final-evidence/cliente-historial-390.jpg) | Solicitudes propias y filtros. |
| 14 | Perfil público del técnico | `/technicians/:id` | [1440](premium-final-evidence/perfil-publico-1440.jpg) | [390](premium-final-evidence/perfil-publico-390.jpg) | Avatar, especialidades, solicitud y reseñas. |
| 15 | Registro móvil | `/register` | [1440](premium-final-evidence/registro-1440.jpg) | [390](premium-final-evidence/registro-390.jpg) | Selección de rol y consentimiento. |
| 16 | Registro de escritorio | `/register` | [1440](premium-final-evidence/registro-1440.jpg) | [390](premium-final-evidence/registro-390.jpg) | Formulario y panel visual. |
| 17 | Primitivas y estados compartidos | `Transversal` | [1440](premium-final-evidence/cliente-panel-1440.jpg) | [390](premium-final-evidence/cliente-panel-390.jpg) | Colores, botones, tarjetas, dock, estados y diálogos. |
| 18 | Solicitud · servicio y ubicación | `/client/requests/new` | [1440](premium-final-evidence/cliente-solicitud-1440.jpg) | [390](premium-final-evidence/cliente-solicitud-390.jpg) | Selección compatible y datos de ubicación. |
| 19 | Solicitud · técnico y revisión | `/client/requests/new` | [1440](premium-final-evidence/cliente-seleccion-1440.jpg) | [390](premium-final-evidence/cliente-seleccion-390.jpg) | Resumen previo al envío en la captura de revisión. |
| 20 | Panel técnico móvil | `/technician` | [1440](premium-final-evidence/tecnico-panel-1440.jpg) | [390](premium-final-evidence/tecnico-panel-390.jpg) | Disponibilidad y accesos inferiores. |
| 21 | Panel operativo técnico | `/technician` | [1440](premium-final-evidence/tecnico-panel-1440.jpg) | [390](premium-final-evidence/tecnico-panel-390.jpg) | Disponibilidad, actividad y reseñas. |
| 22 | Ejecución de un trabajo | `/technician/requests/:id` | [1440](premium-final-evidence/tecnico-detalle-1440.jpg) | [390](premium-final-evidence/tecnico-detalle-390.jpg) | Historial y diálogo de finalización. |
| 23 | Perfil profesional | `/technician/profile` | [1440](premium-final-evidence/tecnico-perfil-1440.jpg) | [390](premium-final-evidence/tecnico-perfil-390.jpg) | Especialidades, ubicación y disponibilidad. |
| 24 | Solicitudes recibidas | `/technician/requests` | [1440](premium-final-evidence/tecnico-solicitudes-1440.jpg) | [390](premium-final-evidence/tecnico-solicitudes-390.jpg) | Filtros operativos y acceso a detalle. |
| 25 | Descubrimiento de técnicos | `/services` | [1440](premium-final-evidence/tecnicos-publicos-1440.jpg) | [390](premium-final-evidence/tecnicos-publicos-390.jpg) | Cobertura y especialidad. |
| 26 | Inicio de FixGo | `/` | [1440](premium-final-evidence/inicio-1440.jpg) | [390](premium-final-evidence/inicio-390.jpg) | Hero fotográfico y categorías ilustradas. |

## Estados y vistas adicionales

| Vista | Escritorio | Móvil |
| --- | --- | --- |
| Servicios administrados | [1440](premium-final-evidence/admin-servicios-1440.jpg) | [390](premium-final-evidence/admin-servicios-390.jpg) |
| Diálogo de servicio | [1440](premium-final-evidence/admin-dialogo-1440.jpg) | [390](premium-final-evidence/admin-dialogo-390.jpg) |
| Revisión antes de confirmar | [1440](premium-final-evidence/cliente-revision-1440.jpg) | [390](premium-final-evidence/cliente-revision-390.jpg) |
| Formulario de calificación | [1440](premium-final-evidence/cliente-calificacion-1440.jpg) | [390](premium-final-evidence/cliente-calificacion-390.jpg) |
| Diálogo de finalización | [1440](premium-final-evidence/tecnico-dialogo-1440.jpg) | [390](premium-final-evidence/tecnico-dialogo-390.jpg) |
| Acceso restringido | [1440](premium-final-evidence/acceso-restringido-1440.jpg) | [390](premium-final-evidence/acceso-restringido-390.jpg) |
| Contenido vacío | [1440](premium-final-evidence/estado-vacio-1440.jpg) | [390](premium-final-evidence/estado-vacio-390.jpg) |
| Carga | [1440](premium-final-evidence/estado-carga-1440.jpg) | [390](premium-final-evidence/estado-carga-390.jpg) |
| Fallo de conexión | [1440](premium-final-evidence/estado-error-1440.jpg) | [390](premium-final-evidence/estado-error-390.jpg) |
| Formulario inválido | [1440](premium-final-evidence/formulario-invalido-1440.jpg) | [390](premium-final-evidence/formulario-invalido-390.jpg) |
| Ruta no encontrada | [1440](premium-final-evidence/error-404-1440.jpg) | [390](premium-final-evidence/error-404-390.jpg) |

## Inventario de recursos

- `frontend/public/premium/` conserva cinco archivos WebP de la Fase 1. Cuatro composiciones maestras ilustran el retrato del inicio, electricidad, plomería y mantenimiento. Se generaron con ImageGen para FixGo y su uso está sujeto a los términos del generador. [Procedencia y criterio de uso](PREMIUM_PHASE1.md#recursos-de-la-interfaz).
- `frontend/src/components/domain/ServiceIllustration.tsx` contiene 12 SVG originales del proyecto: Luminarias, Tomacorrientes, Fallas eléctricas, Mantenimiento eléctrico, Fugas, Grifería, Destape de tuberías, Sanitarios, Pintura, Montaje de muebles, Puertas y Mantenimiento general. Los servicios nuevos sin dibujo específico usan la caja de herramientas genérica. No se incorporaron licencias de terceros.
- El avatar combina un icono genérico y las iniciales del nombre público. Los iconos provienen de Lucide, dependencia existente. No se descargan fuentes ni fotografías en tiempo de ejecución.
- [Sistema de diseño](../../DESIGN.md#fixgo-premium--v110).

## Verificación final

| Comprobación | Evidencia |
| --- | --- |
| Frontend | `npm run lint:frontend`, `npm run typecheck:frontend`, `npm run build:frontend` y 73/73 pruebas con cobertura. Líneas 82,79 %, ramas 73,00 %. |
| Backend | `npm run lint`, `npm run typecheck`, `npm run build` y 115/115 pruebas con cobertura usando `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1`. Líneas 87,71 %, ramas 83,12 %. Incluye las 29 operaciones OpenAPI. |
| Cliente · Chromium | Inicio de sesión HttpOnly, navegación, creación manual, confirmación, detalle y reseña publicada. El panel informa si se intenta abrir una sección reservada a otro rol. |
| Técnico · Chromium | Solicitud recibida, dirección oculta antes de aceptar, dirección visible después, inicio y finalización del trabajo. |
| Administrador · Chromium | Acceso al panel y listas, pestañas reales de catálogo, diálogo de servicio con foco restaurado y cierre de sesión que devuelve 401 en `/me`. Las mutaciones administrativas están cubiertas en la batería de backend. |
| Responsive | 19 rutas × 6 anchos (360, 390, 768, 1024, 1440 y 1920 px). Se comprueban títulos, desbordamiento del documento y controles, imágenes, IDs, destinos activos del dock y visibilidad de la última acción. |
| Accesibilidad | Enlace de salto, foco visible, Escape en menú y diálogos, nombre accesible de casillas y disponibilidad en el árbol de Chromium y movimiento reducido. Los estados de error y carga se inspeccionaron con fallos y demoras locales controlados. |
| Aislamiento | API Express real con MongoDB temporal y cuentas de demostración. Las 29 operaciones se validaron en bases separadas; el recorrido no hizo peticiones a Gemini ni a otros orígenes. |

El [reporte de Chromium](premium-final-evidence/report.json) y el [comprobador](premium-chromium.cjs) acompañan las capturas. Para reproducir contra la vista previa aislada, ejecuta `node docs/qa/premium-chromium.cjs` desde la raíz con `FIXGO_VISUAL_ADMIN_PASSWORD` definido en el entorno privado. Ejecuta con `FIXGO_VISUAL_STATES_ONLY=1` para capturar los estados públicos sin iniciar sesión. Las pruebas automatizadas usaron `FIXGO_TEST_MONGODB_URI` con puerto 27028 y nombres de base únicos. La auditoría es parcial respecto a WCAG 2.2 AA y no sustituye pruebas con lector de pantalla o dispositivo físico.

## Rendimiento de producción

Comparación con el build de la Fase 1, publicado en su informe y medido con el mismo lockfile y Vite. Los tamaños están en kB decimales.

| Medida | Fase 1 | Candidato |
| --- | ---: | ---: |
| JS inicial comprimido, incluidos los chunks de proveedor | 164,92 | 165,84 |
| CSS inicial comprimido | 11,63 | 13,32 |
| JS y CSS iniciales comprimidos | 176,55 | 179,16 |
| Imágenes raster del catálogo completo (recursos únicos, sin caché) | 86,23 | 0 |
| WebP disponibles en el paquete completo | 254,90 | 254,90 |

La diferencia inicial es de 2,61 kB comprimidos. El dibujo de cada servicio se entrega en el JS compartido y el catálogo prescinde de descargas de fotos de oficio. Las imágenes de inicio mantienen variantes de 640 y 1200 px. Los módulos de cliente, técnico y administración conservan carga diferida. Se compararon tamaños y composición bajo Chromium. Quedan fuera las métricas de campo y las pruebas de latencia productiva.

La integración en develop volvió a ejecutar los tres recorridos E2E y las 114 comprobaciones de Chromium con cero hallazgos del comprobador. Se conservaron las 64 capturas porque el código fuente, los recursos gráficos y la configuración de compilación son idénticos a ff4ff07.

**Dictamen:** diseño aprobado por el Product Owner e integrado localmente en v1.1.0.
