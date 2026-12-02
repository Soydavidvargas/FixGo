# Publicación de FixGo Premium v1.1.0

La aceptación cubre el entorno local. La publicación y las comprobaciones con servicios externos requieren autorización y un entorno independiente con datos ficticios.

| Área | Revisado en el repositorio | Pendiente antes de publicar |
| --- | --- | --- |
| GitHub | Existe un remoto GitHub. Sin workflows de GitHub Actions rastreados. | Confirmar repositorio de destino, permisos, revisiones obligatorias y protección de ramas. Ejecutar CI y aprobar el commit antes de publicar. |
| MongoDB Atlas | La conexión del backend toma `MONGODB_URI`; se verificó con MongoDB local aislado. | Validar proyecto y región, red, usuario `readWrite` limitado, URI privada con TLS, índices, respaldo y restauración aislada. |
| Render | Scripts de build/arranque y health listos. No hay manifiesto Render versionado. | Configurar en raíz `npm ci --include=dev && npm run build`, `npm run start`, `PORT` del host y `/api/v1/health`. Verificar reinicio, logs y rate limit detrás del proxy. |
| Vercel | `vercel.json` define build, salida y rewrite de API antes del fallback SPA. El destino Render usa un dominio de ejemplo `.invalid`. | Sustituir el destino por el Render HTTPS autorizado, conservar `VITE_API_BASE_URL=/api/v1` y validar rutas SPA y `Cache-Control: no-store`. |
| Variables y Gemini | Plantillas separan secretos del backend y configuración pública. | Definir `NODE_ENV=production`, `APP_ORIGIN` exacto del frontend, `GEMINI_ENABLED=false`, `ENABLE_SWAGGER=false`, `MONGODB_URI` y `JWT_SECRET` privados. Mantener vacíos modelo y clave. |
| HTTPS, cookies y proxy | Backend define `HttpOnly`, `SameSite=Lax` y `Secure` en producción. El frontend usa el proxy de mismo origen. | En staging HTTPS, validar `Origin`, `Set-Cookie`, ausencia de `Domain` y caché compartida, login, logout, revocación y rechazo de origen ajeno. |
| Aceptación operativa | Regresión local y evidencia Chromium del candidato. | Completar accesibilidad con tecnología de asistencia, rendimiento en el entorno real y ensayo de reversión. Obtener aceptación de publicación. |

[Manual técnico](SPRINT4_RELEASE_RUNBOOK.md) · [Proxy Vercel](DEPLOYMENT_VERCEL.md) · [Evidencia Premium](qa/PREMIUM_FINAL_ACCEPTANCE.md).
