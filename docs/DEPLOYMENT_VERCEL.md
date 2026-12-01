# Guía de Despliegue Frontend en Vercel y Proxy HTTPS — FixGo

Esta guía complementa el [Manual técnico y preparación de despliegue](SPRINT4_RELEASE_RUNBOOK.md) y define la configuración aprobada para publicar el frontend SPA desde el monorepo sin exponer secretos ni romper las cookies de sesión `HttpOnly`.

---

## 1. Arquitectura de Mismo Origen (Vercel → Render)

```text
Navegador (HTTPS https://<tu-app>.vercel.app)
   │
   ├── GET /client, /services, ...  ──► Rewrite SPA (/index.html) en frontend/dist
   └── /api/v1/* (credentials: include) ──► Rewrite Vercel (/api/:path*) ──► Express en Render (HTTPS)
```

- **Por qué proxy en el mismo origen**: el frontend consume `VITE_API_BASE_URL=/api/v1` (definido en [frontend/.env.example](../frontend/.env.example)). Al enrutar `/api/:path*` mediante [vercel.json](../vercel.json), el navegador percibe todas las respuestas y la cookie de sesión `HttpOnly; Secure; SameSite=Lax` bajo el dominio visible de Vercel, evitando bloqueos de cookies de terceros en navegadores modernos.
- **Sin secretos en el cliente**: las únicas variables de frontend usan el prefijo `VITE_` (públicas). Claves privadas (`JWT_SECRET`, `MONGODB_URI`, y una eventual `GEMINI_API_KEY`) residen exclusivamente en las variables privadas del servidor Express en Render. Mientras `GEMINI_ENABLED=false`, el sistema funciona al 100 % con selección manual.

---

## 2. Configuración del Proyecto en Vercel (Monorepo)

En [vercel.json](../vercel.json) (raíz del repositorio):

| Parámetro | Valor | Propósito |
|---|---|---|
| `installCommand` | `npm ci` | Instala workspaces (`@fixgo/frontend` y dependencias raíz) desde `package-lock.json`. |
| `buildCommand` | `npm run build:frontend` | Ejecuta `tsc -b && vite build` en `@fixgo/frontend`. |
| `outputDirectory` | `frontend/dist` | Carpeta estática generada con chunks code-split y CSS compilado. |
| Variable pública en Vercel | `VITE_API_BASE_URL=/api/v1` | Ruta relativa obligatoria para usar el proxy `/api/*`. |

---

## 3. Reglas de Reescritura, Recarga SPA y Seguridad

1. **Orden estricto en `rewrites` de `vercel.json`**:
   - **Primero**: `/api/:path*` → `https://<servicio-render>.onrender.com/api/:path*` (antes de publicar, sustituir `https://fixgo-api.onrender.com` por el dominio HTTPS autorizado del servicio Render).
   - **Segundo**: `/((?!api/).*)` → `/index.html` para permitir recarga directa (`F5`) en rutas internas (`/client/requests`, `/technician/profile`, `/admin/users`, etc.) sin recibir `404` ni capturar rutas `/api/*`.
2. **Caché y cabeceras HTTP**:
   - `/api/(.*)` declara `Cache-Control: no-store, max-age=0` para impedir almacenamiento en caché compartida de sesiones o respuestas privadas.
   - Todas las rutas incluyen `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y `X-Frame-Options: DENY`.
3. **Alineación obligatoria en Render (`backend`)**:
   - `APP_ORIGIN=https://<tu-app>.vercel.app` (origen exacto HTTPS visible por el usuario).
   - `NODE_ENV=production`, `ENABLE_SWAGGER=false`, `GEMINI_ENABLED=false`.
   - Confirmar en staging que el proxy preserva `Origin` y no reescribe `Domain` de `Set-Cookie`.

---

## 4. Verificación Previa a Publicación (Staging)

1. Recargar manualmente `/services`, `/client/requests` y `/admin` (`200 OK` devolviendo la SPA).
2. Comprobar `GET https://<tu-app>.vercel.app/api/v1/health` (`200`, `{"status":"ok"}`, `Cache-Control: no-store`).
3. Ejecutar flujo completo login → cookie `HttpOnly; Secure; SameSite=Lax` → creación idempotente → logout/revocación (`401` tras desactivar cuenta).
4. Confirmar que el bundle `frontend/dist` no contiene URLs privadas, credenciales ni claves de API.
