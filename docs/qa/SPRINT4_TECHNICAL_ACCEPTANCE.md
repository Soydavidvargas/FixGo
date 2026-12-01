# FixGo · Acta técnica del candidato Sprint 4

**1 de diciembre de 2026.** El Sprint 3 cerró condicionalmente en `develop@e8c12c5` tras verificar el candidato visual de Antigravity. El candidato Sprint 4 se verificó en `sprint4/backend-release`. Los commits de código son `5928842` para el lockfile y `aa55de2` para idempotencia y protección de respuestas. El commit de QA es `00c36e2`. [Acta de cierre Sprint 3](SPRINT3_TECHNICAL_ACCEPTANCE.md)

## Dictamen

**Aceptación técnica local del candidato en modo manual. Publicación pendiente.** El API recupera el 201 original durante 24 h si el mismo cliente presenta la misma clave y datos equivalentes, incluso después de una transición. MongoDB conserva una sola solicitud ante concurrencia o pérdida de respuesta. El formulario genera la clave por envío y dirige al historial ante incertidumbre. La posible acción visual «Recuperar confirmación» se entregó como contrato a Antigravity en el handoff. La API mantiene compatibilidad con clientes anteriores que omiten el encabezado.

## Verificaciones

| Comprobación | Resultado final |
| --- | --- |
| `npm ci`, lint, typecheck y build de ambos workspaces | Aprobados. Vite advierte sobre un paquete principal de 630,32 kB minificados. |
| Backend unitario e integración HTTP con MongoDB 7 aislado | 115 aprobadas de 115, 18 archivos. |
| Frontend unitario e integración HTTP con MongoDB 7 aislado | 70 aprobadas de 70, 11 archivos. |
| Chromium | Aprobado para los tres roles, incluyendo móvil a 360 px, validación de sesión revocada, selección manual, dirección según estado, reseña y pérdida del 201. La recuperación explícita con la misma clave dejó un solo documento. |
| OpenAPI | 29/29 operaciones con respuesta exitosa conforme al esquema, UTF-8 y 13 operaciones con declaración de 413. Se ejercitaron errores estándar, conflictos de idempotencia y las regresiones de autorización. |
| Dependencias | Auditorías completa y de producción con cero vulnerabilidades reportadas tras actualizar la dependencia de desarrollo. |
| Arranque real compilado | Health 200 y `no-store` en un puerto dinámico con MongoDB aislado y entorno de producción. La parada por señal POSIX queda para el entorno de publicación. |
| Carga RNF-007 | 20 usuarios, 10.027 peticiones, p50 24,78 ms, p95 64,24 ms, p99 79,86 ms, 666,65 RPS y 0 errores. |

| Cobertura V8 | Líneas | Ramas | Sentencias | Funciones |
| --- | ---: | ---: | ---: | ---: |
| Backend | 87,71 % | 83,12 % | 87,77 % | 95,62 % |
| Frontend | 81,80 % | 72,38 % | 79,20 % | 79,83 % |

La regresión de concurrencia reprodujo dos documentos en la base anterior y pasó con la solución. Las pruebas frontend nuevas cubren cancelación rechazada tras transición, historial técnico, recuperación tras fallo de red en indicadores y una nueva intención tras rechazo explícito. La corrida Chromium se mide por separado de V8. Se usó MongoDB temporal con datos ficticios. Gemini siguió deshabilitado y el recorrido controlado de Chromium registró cero llamadas al proveedor. [Informe de rendimiento](SPRINT4_PERFORMANCE.md) · [Auditoría de seguridad](SPRINT4_SECURITY_REVIEW.md)

## Trazabilidad y condiciones de publicación

De 54 requisitos y reglas, **48 verificados**, **3 parciales** (`RNF-002`, `RNF-013`, `RN-011`), **1 pendiente** (`RNF-010`) y **2 bloqueados** (`RF-011`, `RNF-005`). RNF-007 se verificó en el alcance local con los criterios de la SRS. [Matriz final](TRACEABILITY_MATRIX.md)

- Operación debe verificar respaldo y restauración en Atlas, TLS, proxy Vercel/Render, IP efectiva para rate limiting, caché, CSP, apagado por señal y carga de staging antes de publicar.
- Se requiere auditoría integral WCAG 2.2 AA con revisión por teclado y lector de pantalla.
- El responsable debe aprobar aviso, retención, canal de titulares y transferencia de datos, con su revisión jurídica. [Evidencia RNF-013](SPRINT4_PRIVACY.md)
- El Product Owner debe confirmar que revocó la clave expuesta. La prueba real de Gemini queda bloqueada y requiere una nueva clave privada con autorización. Se conserva el modo manual.

## Entrega y reproducción

El manual reúne instalación, arranque, arquitectura, diccionario de datos, API, migración autorizada, rollback y procedimiento de respaldo. El handoff documenta la interfaz de idempotencia y la arquitectura del navegador para Antigravity. [Manual técnico](../SPRINT4_RELEASE_RUNBOOK.md) · [Handoff](../ai/handoffs/CODEX-SPRINT4-IDEMPOTENCIA.md) · [Respaldo y recuperación](../MONGODB_RECOVERY.md)

Desde la raíz, usa el procedimiento de [MongoDB efímero](SPRINT4_PERFORMANCE.md#reproducción). Ejecuta los comandos de verificación dentro de su bloque `try`, después de confirmar que el contenedor responde y antes de detenerlo. Se asigna una base nueva `fixgo_test_<32hex>` a cada suite:

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run lint:frontend
npm.cmd run typecheck:frontend
npm.cmd run build:frontend

$env:FIXGO_VERIFY_SPRINT2_BACKEND_FIXES='1'
$env:FIXGO_REQUIRE_FRONTEND_BACKEND_TESTS='1'
$env:GEMINI_ENABLED='false'
$env:GEMINI_API_KEY=''
$env:GEMINI_MODEL=''
$env:FIXGO_TEST_MONGODB_URI="mongodb://$binding/fixgo_test_$([guid]::NewGuid().ToString('N'))"
npm.cmd run test:coverage
$env:FIXGO_TEST_MONGODB_URI="mongodb://$binding/fixgo_test_$([guid]::NewGuid().ToString('N'))"
npm.cmd run test:coverage --workspace=@fixgo/frontend
$env:FIXGO_TEST_MONGODB_URI="mongodb://$binding/fixgo_test_$([guid]::NewGuid().ToString('N'))"
node frontend/e2e/internal-flow.mjs
npm.cmd audit
npm.cmd audit --omit=dev
```

Para Chromium usa Playwright y el navegador ya aprovisionados, con `FIXGO_PLAYWRIGHT_MODULE` apuntando a su `index.mjs` y `FIXGO_CHROMIUM_EXECUTABLE` al binario, si están instalados fuera de este workspace. `$binding` es el puerto publicado del contenedor efímero y debe ser distinto de 27017.
