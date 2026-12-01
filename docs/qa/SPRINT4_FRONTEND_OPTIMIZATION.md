# Informe de Optimización Frontend, Rendimiento y Accesibilidad — Sprint 4

- **Rama**: `sprint4/frontend-release` (basada en `sprint4/backend-release@9382cfd` / `develop@e8c12c5`)
- **Entorno medido**: Build real de producción (`frontend/dist` + `backend/dist/app.js`) servido en `127.0.0.1` con MongoDB local efímero, `GEMINI_ENABLED=false` y Chrome headless (`1440×900`).

---

## 1. Estrategia de Optimización Aplicada

1. **Lazy loading por módulos en [router.tsx](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-release/frontend/src/app/router.tsx)**:
   - Se mantuvieron estáticas las rutas de primer impacto público y autenticación (`LandingRoute`, `LoginRoute`, `RegisterRoute`, `ServicesRoute`, `TechnicianRoute`) para evitar cascadas adicionales en la entrada pública.
   - Se separaron bajo demanda con `React.lazy()` y `<Suspense fallback={<LoadingState label="Cargando vista..." rows={3} />}>` los módulos protegidos de `clientRoutes`, `technicianRoutes`, `adminRoutes` y `NotFoundPage`.
2. **Segmentación de chunks vendor en [vite.config.ts](file:///C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/frontend-release/frontend/vite.config.ts)**:
   - Configuración nativa de Rolldown (`build.rolldownOptions.output.codeSplitting.groups`) separando `react-vendor`, `ui-vendor` y `validation-vendor` para maximizar caché de navegador y eliminar la advertencia `> 500 kB`.

---

## 2. Mediciones Reales: ANTES vs. DESPUÉS

### A. Artefactos de compilación (`npm run build:frontend`)

| Métrica de Build | ANTES (Monolito) | DESPUÉS (Optimizado) | Diferencia |
|---|---|---|---|
| Advertencia chunk `> 500 kB` | Sí (`630.32 kB`) | **No (0 advertencias)** | Eliminada |
| Entrada JS principal (`index`) | `630.32 kB` (`187.04 kB` gzip) | `79.10 kB` (`22.45 kB` gzip) | **-87.45 %** entrada |
| `react-vendor` | Incluido en `index` | `257.85 kB` (`81.93 kB` gzip) | Cacheable independiente |
| `ui-vendor` | Incluido en `index` | `106.65 kB` (`34.55 kB` gzip) | Cacheable independiente |
| `validation-vendor` | Incluido en `index` | `86.01 kB` (`24.44 kB` gzip) | Cacheable independiente |
| Lazy chunks bajo demanda | `0` (todo inicial) | `clientRoutes` `37.31 kB` · `adminRoutes` `30.45 kB` · `technicianRoutes` `24.02 kB` · `NotFoundPage` `0.45 kB` | Descarga solo por rol |
| CSS principal | `43.38 kB` (`8.07 kB` gzip) | `43.38 kB` (`8.07 kB` gzip) | Estable |

### B. Carga fría en navegador real (Chrome headless `1440×900`, `127.0.0.1`)

| Ruta | Métrica | ANTES | DESPUÉS | Variación |
|---|---|---|---|---|
| `/` | JS decodificado inicial | `630,324 B` | `533,484 B` | **-96,840 B (-15.36 %)** |
| `/` | First Contentful Paint (`FCP`) | `544 ms` | `412 ms` | **-132 ms (-24.26 %)** |
| `/` | `DOMContentLoaded` / `Load` | `463 ms` / `465 ms` | `329 ms` / `330 ms` | **-134 ms / -135 ms** |
| `/services` | `FCP` / `Load` | `400 ms` / `338 ms` | `316 ms` / `256 ms` | **-84 ms / -82 ms** |
| `/login` | `FCP` / `Load` | `440 ms` / `383 ms` | `292 ms` / `218 ms` | **-148 ms / -165 ms** |

*Nota*: Las mediciones corresponden a ejecución controlada sobre loopback local (`127.0.0.1`) y reflejan el recorte real de JavaScript analizado en carga inicial al diferir los módulos `client`, `technician` y `admin`; en producción CDN con HTTP/2 el ahorro en caché de vendor chunks incrementa en visitas recurrentes.

---

## 3. Verificación de Idempotencia, Responsive y Accesibilidad

- **Idempotencia desde `/client/requests/new` (`Idempotency-Key`)**:
  - Envío real desde la interfaz generó la cabecera `Idempotency-Key: ce9c701b-4380-4608-8a14-fa12e2c743db` (`201 Created`).
  - El reenvío idéntico con la misma clave devolvió `201` y mantuvo exactamente **`1` documento** en MongoDB (`externalRequests = []`, Gemini deshabilitado).
- **Responsive (`360 px`, `390 px`, `768 px`, `1024 px`, `1440 px`)**:
  - **0 desbordamientos horizontales** (`overflowX: false`) verificados en `/`, `/services`, `/client`, `/client/requests` y `/client/requests/new` tras activar el lazy loading.
- **Accesibilidad verificada en navegador**:
  - Recorrido secuencial con tecla `Tab` sobre el enlace de salto (`Ir al contenido principal`), marca y enlaces de navegación sin trampas de foco.
  - Apertura y cierre con tecla `Escape` de `ConfirmDialog` en `/admin/users` (`dialogOpened: true`, `dialogClosedOnEsc: true`).
  - Se conserva el límite documentado en [SPRINT3_VISUAL_ACCEPTANCE.md](SPRINT3_VISUAL_ACCEPTANCE.md): falta validación manual en vivo con lector de pantalla externo (NVDA/JAWS/VoiceOver) y auditoría integral `axe-core` sobre staging para declarar conformidad WCAG 2.2 AA completa.
