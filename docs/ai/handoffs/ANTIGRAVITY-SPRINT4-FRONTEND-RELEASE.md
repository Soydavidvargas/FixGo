# Handoff Final Sprint 4 — Frontend Optimization, Vercel & Evidencias (`sprint4/frontend-release`)

- **Base**: `sprint4/backend-release@9382cfd` (sobre `develop@e8c12c5`).
- **Alcance**: Optimización de bundle y lazy loading de rutas, verificación browser de idempotencia/responsive/teclado, configuración Vercel + proxy HTTPS, manual de usuario con capturas y guion académico SENA. Sin cambios en `backend/` ni `openapi.yaml`.

---

## 1. Archivos añadidos y modificados

- **Optimización y lazy loading**:
  - `frontend/vite.config.ts`: separación de chunks vendor (`react-vendor`, `ui-vendor`, `validation-vendor`) mediante `build.rolldownOptions.output.codeSplitting`.
  - `frontend/src/app/router.tsx`: `React.lazy()` + `Suspense` para `clientRoutes`, `technicianRoutes`, `adminRoutes` y `NotFoundPage` (rutas públicas principales estáticas para evitar cascada inicial y advertencia de import duplicado).
  - `frontend/tests/unit/layouts-and-routing.test.tsx`: uso de `findByRole`/`findByText` para esperar los chunks diferidos en pruebas de rutas.
  - `docs/qa/SPRINT4_FRONTEND_OPTIMIZATION.md`: tabla real ANTES vs DESPUÉS (`630.32 kB` monolítico → `79.10 kB` entrada + chunks vendor/rol, `-15.36 %` JS decodificado inicial en `/`, `FCP` `544 ms → 412 ms` en Chrome headless local), idempotencia (`Idempotency-Key`), responsive `360–1440 px` y límites a11y.
- **Preparación Vercel y proxy HTTPS**:
  - `vercel.json`: monorepo (`npm ci`, `npm run build:frontend`, `frontend/dist`), rewrite prioritario `/api/:path*` → Render (placeholder `https://fixgo-api.onrender.com/api/:path*` a sustituir por URL real autorizada), fallback SPA `/((?!api/).*)` → `/index.html`, `Cache-Control: no-store` en `/api/(.*)` y cabeceras de seguridad.
  - `frontend/.env.example`: `VITE_API_BASE_URL=/api/v1`.
  - `docs/DEPLOYMENT_VERCEL.md`: guía de proxy mismo origen, cookies `HttpOnly; Secure; SameSite=Lax` y checklist staging.
- **Documentación y evidencias académicas**:
  - `docs/USER_MANUAL.md`: manual completo para Visitantes, Clientes, Técnicos y Administradores con capturas reales de `docs/qa/visual-evidence/` y énfasis en selección manual sin Gemini.
  - `docs/SPRINT4_DEMO_SCRIPT_SENA.md`: guion de sustentación SENA enlazando la matriz de 26 interfaces (`docs/qa/SPRINT3_VISUAL_ACCEPTANCE.md`).

---

## 2. Notas y límites para revisión final de Codex

- **Sin cambios funcionales en lógica API**: `frontend/src/hooks/*`, `frontend/src/services/*`, `frontend/src/app/*Routes.tsx` y `backend/` permanecen intactos respecto a `9382cfd`.
- **Pendiente de staging autorizado**: reemplazar `https://fixgo-api.onrender.com` en `vercel.json` por el servicio real de Render y ejecutar la verificación en vivo sobre HTTPS + auditoría externa con lector de pantalla (NVDA/VoiceOver) y `axe-core` para certificación WCAG 2.2 AA completa (`RNF-010`).
