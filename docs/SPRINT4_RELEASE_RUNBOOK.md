# FixGo · Manual técnico y preparación de despliegue

## Instalación local

Usa Node.js 22 o 24 LTS, npm 11, PowerShell y Docker Desktop desde la raíz del worktree. Para un equipo nuevo, arranca MongoDB con `docker compose -p fixgo up -d --wait mongodb`. En un equipo con datos, usa el contenedor `fixgo-mongodb` y su volumen existentes. Configura `backend/.env` desde `backend/.env.example` con `PORT=3000`, `MONGODB_URI=mongodb://127.0.0.1:27017/fixgo`, `APP_ORIGIN=http://localhost:5173` y un `JWT_SECRET` aleatorio de al menos 32 caracteres. Mantén `GEMINI_ENABLED=false` y deja vacíos el modelo y la clave.

```powershell
npm.cmd ci
npm.cmd run seed
# Aprovisionar ADMIN solo para una nueva instalación. Usar ADMIN_* de proceso.
npm.cmd run create-admin
npm.cmd run dev
```

En una segunda terminal de la misma carpeta ejecuta `npm.cmd run dev:frontend` y abre `http://localhost:5173`. Comprueba `Invoke-RestMethod http://127.0.0.1:3000/api/v1/health`. La inicialización repetible añade tres categorías y doce servicios. Conserva las credenciales en el entorno privado. [Arranque local detallado](qa/SPRINT3_TECHNICAL_ACCEPTANCE.md)

## Arquitectura, datos y API

El navegador carga React/Vite y usa `/api/v1` en el mismo origen. Vite reenvía al backend local. Para producción se propone Vercel como proxy inverso y Render para Express, con MongoDB Atlas en red restringida. Express aplica origen, autenticación por cookie, rol, estado activo y propiedad antes de acceder a datos privados. MongoDB mantiene sesiones revocables, solicitudes históricas y sus transiciones. Gemini es un adaptador del backend y está deshabilitado en ambos entornos. [TRD](FixGo_TRD_v1.0.pdf) · [OpenAPI](../openapi.yaml)

| Colección | Datos y controles |
| --- | --- |
| `users` | Nombre, correo único normalizado, hash de contraseña, rol, actividad, consentimiento y control de versiones para administración. Los DTO privados excluyen el hash. |
| `sessions` | Identificador de sesión único, usuario, fecha de creación y vencimiento. La comprobación de vigencia es inmediata. Mongo elimina el registro vencido por TTL. |
| `categories`, `services` | Catálogo editable con desactivación lógica. Slug de categoría único e índice servicios por categoría y actividad. |
| `technician_profiles` | Referencia única a usuario, códigos DIVIPOLA, especialidades, disponibilidad, experiencia y ficha profesional. Índices de búsqueda por municipio, departamento y especialidad. |
| `requests` | Cliente, técnico, servicio, descripción, códigos DIVIPOLA, dirección, estado, historial y fechas. Índices cliente/fecha y técnico/estado. Los metadatos de idempotencia son internos e inmutables y tienen índice único parcial por cliente y huella de clave. |
| `reviews` | Solicitud única, cliente, técnico, calificación, comentario opcional y fecha. Solo al completar la solicitud. |
| `system_locks` | Coordinación de escrituras administrativas para preservar el último administrador activo. |

La referencia para consumidores es `openapi.yaml` y el prefijo `/api/v1`. Localmente se puede habilitar Swagger en `/api/v1/docs`. Los errores controlados devuelven `code`, `message` y `requestId`. Los reintentos de una creación con resultado incierto deben reutilizar una clave aleatoria y el mismo cuerpo. El API devuelve el 201 original hasta 24 horas, incluso después de una transición. Conflicto de contenido y vencimiento devuelven 409. Los registros históricos conservan los tres metadatos internos y las claves vencidas no se reciclan. El navegador utiliza una clave por envío y dirige al historial si pierde la respuesta. Existe compatibilidad con clientes anteriores que omiten el encabezado. [Contrato de creación](../openapi.yaml)

## MongoDB Atlas

1. Selecciona un proyecto aislado de staging y una región aprobada tras evaluar latencia, términos y tratamiento internacional de datos. Revisa la versión, límites y capacidad de respaldo del nivel contratado. El ensayo parte de MongoDB 7 local y datos sintéticos. Atlas Free usa MongoDB 8.0. El respaldo automático de Free solo aparece donde Atlas ofrece la vista previa de pago. [Límites de Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) · [Respaldo de clúster Free](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/)
2. Crea un usuario de aplicación exclusivo para la base de destino con `readWrite` acotado a esa base. Separa el usuario temporal de migración y los roles del plano de control. Guarda la URI SRV con TLS y contraseña codificada en los secretos privados de Render. Usa una lista de IP de egreso verificadas del servicio y del operador. La exposición global requiere decisión de infraestructura antes de publicar. [Atlas · usuarios de base de datos](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/) · [Atlas · acceso de red](https://www.mongodb.com/docs/atlas/security/ip-access-list/) · [Render · IP de egreso](https://render.com/docs/outbound-ip-addresses)
3. Para un entorno nuevo, inicia el backend contra la base exclusiva, verifica la creación del índice parcial único, carga el seed y aprovisiona un ADMIN nuevo. Para una migración autorizada, congela escrituras, genera un archivo cifrado con herramientas compatibles, verifica su SHA-256 y restaura solo namespaces autorizados a una base vacía. Excluye usuarios administrativos locales, sesiones y bloqueos operativos del alcance. Valida referencias entre colecciones y aclara si se preservan usuarios no administrativos y su historial antes de aprobar la transferencia.
4. Verifica conteos, índices únicos, sesión nueva, catálogo y creación idempotente con fixtures. Conserva la fuente anterior para reversión. Elige ventana, retención, RPO y RTO con el propietario y ensaya la restauración antes de cambiar tráfico. [Procedimiento local validado](MONGODB_RECOVERY.md) · [Guía de respaldo Atlas](https://www.mongodb.com/docs/atlas/backup-restore-cluster/)

## Render y Vercel

Desde la raíz del monorepo define en Render `npm ci --include=dev && npm run build` y `npm run start`. Mantén `openapi.yaml` disponible en la raíz. Usa el puerto dinámico `PORT` del host y health check `/api/v1/health`. El servidor espera MongoDB y el índice de idempotencia antes de escuchar. SIGTERM y SIGINT cierran el listener y después MongoDB. Usa `NODE_ENV=production`, `ENABLE_SWAGGER=false`, `GEMINI_ENABLED=false`, nivel `info`, y secretos privados `MONGODB_URI` y `JWT_SECRET`. Configura `APP_ORIGIN` con el origen HTTPS exacto del sitio web. [Render · web services](https://render.com/docs/web-services) · [Render · health checks](https://render.com/docs/health-checks)

Para Vercel, instala desde la raíz, ejecuta `npm run build:frontend` y publica `frontend/dist`. Configura `VITE_API_BASE_URL=/api/v1`. Declara primero la reescritura `/api/:path*` hacia `https://<servicio-render>/api/:path*`, y después la regla de navegación SPA hacia `/index.html`. Verifica que el proxy preserve el `Origin` del navegador y devuelva `Set-Cookie` del API como cookie del sitio visible, con `HttpOnly`, `Secure`, `SameSite=Lax` y sin `Domain`. Evita el caché compartido de respuestas autenticadas. Las llamadas desde el navegador al dominio independiente de Render someterían la cookie a las restricciones de terceros. [Vercel · reescrituras](https://vercel.com/docs/routing/rewrites)

Antes de publicar, verifica HTTPS, el proxy, el origen de las mutaciones, logout, revocación, `Set-Cookie`, ausencia de datos privados en registros y cachés, origen efectivo para rate limiting y cierre por SIGTERM durante una solicitud. Una ruta a través de dos proxies requiere confirmar que `trust proxy=1` identifica al cliente y que la cabecera reenviada se sanea. El limitador actual usa memoria por instancia. Las pruebas productivas y un eventual limitador compartido dependen de la topología autorizada.
