# FixGo Premium v1.2.0

Plataforma colombiana de servicios a domicilio (electricidad, plomería y mantenimiento). Monorepo con npm workspaces (`Node.js >= 22`, `TypeScript`, `Express 5`, `Mongoose/MongoDB`, `Zod` y contrato `OpenAPI 3.0.3`).

---

## FixGo Premium en local

v1.2.0 conserva el modo manual y añade un fondo 2D al inicio, una paleta unificada, una pantalla de carga y navegación al desplazarse.

- Frontend: http://localhost:5173/
- Backend: http://127.0.0.1:3000/api/v1/health
- Swagger local: http://127.0.0.1:3000/api/v1/docs/
- [Historial de versiones](CHANGELOG.md) · [Matriz y capturas Premium](docs/qa/PREMIUM_FINAL_ACCEPTANCE.md) · [Checklist de publicación](docs/PUBLICATION_CHECKLIST_V1.1.0.md).

## Estado actual del proyecto

- **Sprint 1 (Especificación y diseño)**: Completado.
- **Sprint 2 (Backend, persistencia y lógica de negocio)** integrado en `develop`, con recomendación de aceptación condicional del backend en modo manual.
  - `45` de `54` requisitos implementados y verificados. `SEC-07` se resolvió y se verificó con las pruebas de concurrencia y las dos regresiones independientes en MongoDB.
  - **IA / Gemini API (`GEMINI_ENABLED=false`)**: deshabilitada por defecto en esta entrega; la plataforma opera íntegramente mediante selección manual sin llamadas externas hasta que el propietario confirme la revocación de la clave anterior (`RNF-005` / `SEC-08`) y provea una clave privada válida con cuota autorizada (`RF-011`).
- **Sprint 3 (Frontend React/Vite/TS)** integrado en `develop`, con aceptación técnica condicional del MVP local en modo manual.
- **Sprint 4 (Rendimiento, despliegue y seguridad operativa)**: entrega técnica local consolidada para operación manual. Idempotencia y pruebas locales verificadas. Pendientes verificaciones operativas y de accesibilidad para publicación.

---

## Documentación principal

- [FixGo_SRS_v1.0.pdf](docs/FixGo_SRS_v1.0.pdf): especificación de requisitos.
- [FixGo_TRD_v1.0.pdf](docs/FixGo_TRD_v1.0.pdf): arquitectura y decisiones técnicas.
- [DESIGN.md](DESIGN.md) y [FixGo_Mockups_v2.0.pdf](docs/FixGo_Mockups_v2.0.pdf): sistema visual de v1.1.0 y referencia histórica de Stitch.
- [openapi.yaml](openapi.yaml): contrato REST (`29` operaciones, `13` cuerpos JSON con `413`).
- [docs/BACKLOG.md](docs/BACKLOG.md): estado por sprint y traslado de requisitos a Sprint 3 y Sprint 4.
- [docs/qa/TRACEABILITY_MATRIX.md](docs/qa/TRACEABILITY_MATRIX.md): matriz de los `54` requisitos.
- [Dictamen de aceptación del Sprint 2](docs/qa/SPRINT2_FINAL_ACCEPTANCE.md)
- [Aceptación técnica y arranque local del Sprint 3](docs/qa/SPRINT3_TECHNICAL_ACCEPTANCE.md)
- [Respaldo y recuperación de MongoDB](docs/MONGODB_RECOVERY.md)
- [Manual técnico y preparación de despliegue del Sprint 4](docs/SPRINT4_RELEASE_RUNBOOK.md)
- [Acta técnica del candidato Sprint 4](docs/qa/SPRINT4_TECHNICAL_ACCEPTANCE.md)
- [Notas de lanzamiento y aceptación local de FixGo v1.0.0](docs/RELEASE_V1.0.0.md)
- [Manual de usuario](docs/USER_MANUAL.md)
- [Guion de sustentación SENA](docs/SPRINT4_DEMO_SCRIPT_SENA.md)
- [AGENTS.md](AGENTS.md): reglas obligatorias para agentes.

---

## Ejecución local del backend (`@fixgo/backend`)

1. Si falta el archivo privado, copiar `.env.example` de la raíz a `backend/.env` y configurar `MONGODB_URI`, `JWT_SECRET` (mínimo 32 caracteres) y `APP_ORIGIN`. Mantener `GEMINI_ENABLED=false` y `GEMINI_API_KEY` vacía.
2. Para una instalación nueva, iniciar MongoDB con `docker compose -p fixgo up -d --wait mongodb`. Para una instalación existente, usar su contenedor y volumen.
3. Instalar dependencias y ejecutar scripts desde la raíz:

```bash
npm ci
npm run seed          # Carga idempotente de 3 categorías y 12 servicios
npm run dev           # Backend en desarrollo
```

Para el alta inicial de ADMIN, ejecuta `npm run create-admin` con `ADMIN_NAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` en el entorno privado del proceso. En otra terminal ejecuta npm run dev:frontend desde la misma raíz. Consulta el [manual técnico](docs/SPRINT4_RELEASE_RUNBOOK.md#instalación-local).

### Scripts de calidad y verificación

```bash
npm run lint
npm run typecheck
npm run build
npm run test:coverage
```

Para ejecutar las pruebas de integración y aceptación contra una instancia aislada de MongoDB:

```bash
# Definir URI exclusiva de prueba (puerto distinto a 27017 y base /fixgo_test_<32hex>)
FIXGO_TEST_MONGODB_URI=mongodb://127.0.0.1:27019/fixgo_test_0123456789abcdef0123456789abcdef
FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1
```

## Estructura actual del repositorio

- `backend/src/{config,controllers,errors,middlewares,models,modules,routes,scripts,services,validators}`: API REST `@fixgo/backend`.
- `backend/tests/{unit,integration,helpers}`: pruebas unitarias, de integración, contrato OpenAPI y aceptación.
- `docs/{ai,qa}` y `docs/BACKLOG.md`: bitácoras multiagente, auditorías QA/seguridad y trazabilidad.
- `frontend/` contiene el workspace web y las integraciones de los tres roles.
