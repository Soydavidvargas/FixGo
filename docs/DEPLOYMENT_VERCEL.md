# Guía de Despliegue Frontend en Vercel y Proxy HTTPS — FixGo

## Demostración académica estática (v1.2.0)

Si el proyecto Vercel ya tiene **Root Directory = `frontend`**, conserva ese valor y activa **Include source files outside of the Root Directory**. Usa **Vite**, **Node.js 24.x**, instalación `npm --prefix .. ci`, compilación `npm run build:demo` y salida `dist`. La configuración `frontend/vercel.json` cubre este caso. El comando anterior `npm run build:frontend` también funciona como alias en ese workspace.

En Vercel, dejar **Root Directory** vacío (raíz del repositorio), elegir **Vite** y **Node.js 24.x**. Los comandos de `vercel.json` son `npm ci` y `npm run build:demo --workspace=@fixgo/frontend`, con salida `frontend/dist`. La instalación usa el lockfile compartido y la publicación solo sirve el frontend. No se requieren variables de entorno para esta publicación estática. El modo demo muestra categorías y servicios de ejemplo. El registro, el inicio de sesión y las áreas privadas requieren un backend. El fallback SPA excluye `/api` y `/assets`.

Las secciones siguientes describen una configuración de referencia para staging con backend autorizado. Sus indicaciones sobre el proxy no se aplican al `vercel.json` de la demo.

Esta guía complementa el [manual técnico](SPRINT4_RELEASE_RUNBOOK.md). Describe la configuración que debe verificarse en staging autorizado para el frontend SPA y las cookies de sesión `HttpOnly`. [Reescrituras de Vercel](https://vercel.com/docs/routing/rewrites)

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
   - **Primero**: `/api/:path*` se reenvía a Render. Sustituye `https://replace-with-authorized-render.invalid` por el origen HTTPS del servicio autorizado antes del ensayo en staging.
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
