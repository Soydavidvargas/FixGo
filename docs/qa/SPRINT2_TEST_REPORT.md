# Informe de pruebas del Sprint 2

CODEX-02 · 27 de noviembre de 2026 · Verificación parcial de la infraestructura

## Base observada

Al inicio, la raíz de FixGo contenía el paquete documental de Sprint 1 y 17 archivos en el índice de `main` sin primer commit. Durante la sesión aparecieron el monorepo, la infraestructura del backend y el handoff `docs/ai/handoffs/ANTIGRAVITY-ETAPA1-INFRA.md`. Se comprobó una copia separada de 29 archivos fuente y configuración, excluidos archivos de entorno, artefactos y dependencias. El hash SHA-256 de su lockfile es `E1362D0948171A645AE18A2DC1149DD16F59B93E8A79048033B791B4D865C5A0`. La copia carece de commit y el resultado debe repetirse en la revisión integrada.

## Comandos y resultados propios

| Comando o comprobación | Resultado |
| --- | --- |
| `node --version` y `npm.cmd --version` | Node 24.16.0 y npm 11.13.0. |
| `npm.cmd ci --offline --ignore-scripts --no-audit --no-fund` en la copia | EPERM al crear el enlace del workspace en Windows. Se retiró la instalación parcial de la copia. Node y npm resolvieron dependencias desde el `node_modules` existente en la raíz. Las versiones no opcionales instaladas coincidieron con el lockfile de la copia. |
| `npm.cmd run lint` | Código 0. |
| `npm.cmd run typecheck` | Código 0. |
| `npm.cmd run build` | Código 0. |
| `npm.cmd run test:coverage` en sandbox | Código 1. Pasaron 17 unitarias y fallaron 10 Supertest por EACCES en loopback antes de recibir HTTP. |
| `npm.cmd run test:coverage` con permiso para loopback | Código 0. Pasaron 27 de 27 pruebas en cuatro archivos, con cero fallos. Incluye las 10 de Supertest. |
| `docker compose config -q` | Código 0. Comprueba la configuración declarada. |
| `npm.cmd audit --offline --json` | Código 0 y cero coincidencias reportadas en modo offline. La comprobación de avisos actuales requiere verificación en línea autorizada. |
| `git diff --cached --check` sobre el índice inicial | Código 2. Cuatro líneas con espacios finales preexistentes, en `DESIGN.md` y `docs/DESIGN.md`, líneas 164 y 189 de cada archivo. |
| OpenAPI y búsqueda selectiva de secretos | Ver [validación API](API_VALIDATION_REPORT.md) y [auditoría de seguridad](SECURITY_AUDIT_REPORT.md). |

## Resultados y cobertura

- Unitarias existentes de la copia. Aprobaron 6 de configuración, 2 de errores y logs y 9 del contrato de recomendaciones. Estas últimas prueban esquemas y helpers. El proveedor, el timeout efectivo y el endpoint quedan sin probar.
- Integración existente. Aprobaron 10 pruebas de salud con doble, Swagger, correlación de solicitudes, 404, JSON inválido, tamaño, Origin y errores inesperados. El doble de salud evitó una conexión MongoDB.
- Cobertura V8 de la infraestructura revisada. 82,99% de sentencias (122/147), 75,96% de ramas (79/104), 85,71% de funciones (30/35) y 82,99% de líneas (122/147). La configuración excluye `src/server.ts` y declaraciones `*.d.ts`. `database.ts` obtuvo 0%. Las ramas están por debajo del 80% propuesto y los módulos pendientes quedan fuera de estas cifras.
- La comprobación independiente con fixtures del validador IA observó combinaciones contradictorias de categoría y aclaración. El caso está abierto en [SEC-03](SECURITY_AUDIT_REPORT.md#hallazgos-de-la-copia-provisional).

Quedan pendientes la infraestructura de pruebas con MongoDB aislado y persistencia, autenticación, catálogo y perfiles, solicitudes y transiciones, adaptador Gemini, casos públicos y administrativos según alcance y verificación de integración tras el commit base. La ejecución de UI, despliegue y rendimiento se registra según la [matriz](TRACEABILITY_MATRIX.md).
