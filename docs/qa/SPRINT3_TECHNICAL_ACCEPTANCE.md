# FixGo · Aceptación técnica del Sprint 3

**1 de diciembre de 2026.** Candidato funcional `5f63bc4` integrado por avance rápido en `develop` desde `dde440b`. Se preservó el trabajo visual de Antigravity hasta `2135d00` y su sincronización `658cfb9`. Las rutas usan los servicios reales por medio de los contratos entregados. El cierre del candidato visual se registra a continuación.

**Dictamen técnico:** aceptación condicional del MVP local en modo manual. Se verificó el flujo cliente–técnico–administrador. Quedan pendientes la idempotencia de solicitudes, el piloto real de Gemini, la confirmación de revocación de la clave expuesta y las verificaciones del Sprint 4. Esta evidencia corresponde al entorno local.

## Cierre condicional del Sprint 3

El candidato visual `ee29d34` conserva el código funcional y añade ajustes de maquetación, encabezados y nombres accesibles. La revisión del delta con `4a36371` confirmó que el backend, los hooks, los servicios API y la reconciliación de solicitudes permanecen intactos. La [auditoría visual](SPRINT3_VISUAL_ACCEPTANCE.md) documenta 95 evaluaciones de 19 rutas en cinco anchos. Codex revisó el delta y una muestra de las 38 capturas, y ejecutó Chromium sobre el build combinado.

La verificación aprobó lint, typecheck y build de ambos workspaces, 66/66 pruebas frontend, 113/113 backend, las 29 operaciones OpenAPI y el recorrido Chromium de los tres roles con MongoDB aislado y Gemini deshabilitado. Cobertura de líneas y ramas respectivamente: frontend 77,76 % y 68,15 %, backend 87,44 % y 82,61 %.

**Dictamen final del Sprint 3.** Cerrado condicionalmente para el MVP local con selección manual. Se mantienen el riesgo de respuesta 201 perdida hasta integrar idempotencia, la auditoría completa de accesibilidad y los pendientes de rendimiento, HTTPS, privacidad operativa, Gemini y revocación de la clave.

## Resultado de verificación

| Comprobación | Antes de integrar | Después de integrar |
| --- | --- | --- |
| `npm ci --offline --no-audit --no-fund` | Aprobado desde el lockfile local | Verificado sobre el mismo lockfile |
| Lint, typecheck y build de ambos workspaces | Aprobados | Aprobados |
| Frontend · unidad e integración HTTP | 66 aprobadas, 0 fallidas | 66 aprobadas, 0 fallidas |
| Backend · unidad e integración HTTP | 113 aprobadas, 0 fallidas | 113 aprobadas, 0 fallidas |
| E2E Chromium · tres roles | Aprobado | Aprobado |
| OpenAPI · 29 operaciones | Aprobadas en la suite HTTP | Aprobadas en la suite HTTP |

| Cobertura V8 | Líneas | Ramas | Sentencias | Funciones |
| --- | ---: | ---: | ---: | ---: |
| Frontend | 77,76 % | 68,13 % | 75,19 % | 76,68 % |
| Backend | 87,44 % | 82,61 % | 87,47 % | 95,58 % |

Las pruebas HTTP usaron MongoDB 7 efímero, puertos de loopback y fixtures ficticios. La suite verificó los esquemas de éxito de las 29 operaciones, UTF-8 estricto y la declaración de HTTP 413 en las 13 operaciones con cuerpo JSON. Chromium cubrió login, selección manual, creación, cancelación, aceptación, ejecución, privacidad, reseña, indicadores, revocación y pérdida de respuesta. Se comprobó ausencia de desborde horizontal a 360 px en alta cliente, detalle técnico y panel administrativo. El recorrido de Chromium se ejecutó por separado de la medición V8. Vite reportó un paquete principal de 629,65 kB minificados.

## Trazabilidad y seguridad

La [matriz de los 54 requisitos y reglas](TRACEABILITY_MATRIX.md) tiene 46 implementados y verificados, 4 parciales (`RNF-002`, `RNF-006`, `RNF-013`, `RN-011`), 2 pendientes del Sprint 4 (`RNF-007`, `RNF-010`) y 2 bloqueados por el proveedor y el Product Owner (`RF-011`, `RNF-005`). `RF-012` queda verificado en modo manual.

- Se comprobó la autoridad del backend sobre rol y propiedad, el rechazo de sesiones revocadas y la ocultación de la dirección al técnico antes de aceptar. SEC-07 sigue cubierto por su suite de concurrencia y la protección del último ADMIN. También se probó que una respuesta privada de una sesión anterior se descarta.
- La revisión de la entrega no encontró un defecto crítico o alto nuevo en el alcance técnico. SEC-08 continúa como hallazgo operativo pendiente. El propietario debe confirmar la revocación de la clave expuesta y autorizar la prueba real después de aprovisionar una clave privada y verificar cuota. Gemini permaneció deshabilitado.
- Prioridades de cobertura pendientes para revisión posterior. Ampliar combinaciones de filtro y recuperación de errores de las rutas administrativas, error de red durante cancelación y transiciones, y estados de carga y fallo del perfil técnico. Quedan verificadas las transiciones válidas e inválidas, la privacidad antes y después de aceptar, la reseña única y los permisos que se ejercitaron en las suites y en Chromium.

## Riesgo confirmado de solicitudes duplicadas

**Gravedad media, integridad operativa.** En Chromium, el servidor guardó una solicitud y devolvió `201`, pero el navegador perdió la respuesta. El formulario bloqueó el reenvío inmediato y abrió el historial al elegir esa opción. MongoDB conservó la solicitud. Un segundo envío explícito del mismo cuerpo devolvió `201` y creó un segundo documento. No hay reintento automático. El bloqueo vive en el formulario abierto.

La SRS exige creación con referencias válidas (`RF-013`), propiedad (`RN-006`), transiciones controladas (`RN-008`) y conservación histórica (`RN-013`). No define unicidad de altas por contenido. Dos altas de la misma necesidad pueden ser intencionales. La unicidad de la reseña (`RN-009`) sigue verificada.

**Propuesta pendiente de aprobación.** Añadir `Idempotency-Key` a `POST /requests` en OpenAPI. Asignar una clave aleatoria por intención de envío y reutilizarla al reconciliar el mismo intento. El backend guardaría, con la inserción, un identificador de cliente, la clave, una huella del cuerpo validado y el resultado de creación. Un índice único parcial por cliente y clave protegería escrituras concurrentes y conservaría compatibilidad con registros anteriores. La repetición del mismo contenido devolvería el resultado original con el mismo ID; una clave reutilizada con un contenido distinto produciría `409`. Acordar compatibilidad, vigencia de las claves y semántica de respuesta antes del cambio. La vigencia de una clave nunca debe eliminar solicitudes históricas.

## Inicio local en Windows

Desde PowerShell, usa el worktree actualizado de `develop`. MongoDB de desarrollo es el contenedor existente en `127.0.0.1:27017/fixgo`. Arráncalo solo si está detenido y comprueba que esté saludable.

```powershell
Set-Location 'C:/Users/Aprendiz/Documents/FixGo/CODEX-02-entrega/worktrees/develop'
if ((docker inspect fixgo-mongodb --format '{{.State.Running}}') -eq 'false') {
    docker start fixgo-mongodb
}
docker inspect fixgo-mongodb --format '{{.State.Health.Status}}'
npm.cmd ci
```

Conserva el archivo privado e ignorado `backend/.env`. Si falta, créalo con `NODE_ENV=development`, `PORT=3000`, `MONGODB_URI=mongodb://127.0.0.1:27017/fixgo`, `APP_ORIGIN=http://localhost:5173`, un `JWT_SECRET` aleatorio de al menos 32 caracteres, `GEMINI_ENABLED=false`, `GEMINI_API_KEY=` y `GEMINI_MODEL=`. La sesión y las credenciales administrativas se gestionan localmente.

En una terminal del mismo worktree, inicia el backend con `npm.cmd run dev`. En otra, ejecuta:

```powershell
$env:VITE_API_BASE_URL='/api/v1'
npm.cmd run dev --workspace=@fixgo/frontend -- --host localhost --port 5173 --strictPort
```

Abre `http://localhost:5173`. El proxy de Vite envía `/api` al backend. Comprueba que `Invoke-RestMethod http://127.0.0.1:3000/api/v1/health` devuelva `status = ok`. Para probar, usa siempre un MongoDB aislado. El [handoff cliente](../ai/handoffs/CODEX-SPRINT3-CLIENTE.md) documenta la reproducción del recorrido E2E.
