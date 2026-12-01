# FixGo · Rendimiento local RNF-007

**1 de diciembre de 2026.** Node 24.16.0, Windows 11 Pro, 28 procesadores lógicos visibles al host, Docker Engine 29.9.3 y MongoDB 7 efímero en loopback. API compilada, configuración de producción, MongoDB con índices y datos sintéticos, y Gemini deshabilitado. La TRD fija carga y umbral sin designar un generador. Se usó Node de la pila aprobada y el [script reproducible](../../backend/tests/performance/ordinary-api.mjs).

Veinte usuarios autenticados distintos, en bucle cerrado con una petición en vuelo por usuario. Se alternaron cinco lecturas y una escritura idempotente por usuario con una clave nueva por alta. Se excluyó el login de la ventana y hubo tres segundos de calentamiento. Se midió desde el inicio de la conexión HTTP hasta el consumo del cuerpo. Las latencias usan rango más próximo. La ventana efectiva fue de 15,04 s.

| Operación | Muestras | p50 ms | p95 ms | p99 ms | RPS | Errores |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GET /categories | 1.666 | 15,69 | 24,21 | 30,51 | 110,77 | 0 |
| GET /services | 1.670 | 21,48 | 34,18 | 39,83 | 111,03 | 0 |
| GET /technicians | 1.671 | 21,20 | 32,90 | 39,70 | 111,10 | 0 |
| GET /me | 1.673 | 27,40 | 41,26 | 50,04 | 111,23 | 0 |
| GET /requests | 1.673 | 27,66 | 40,61 | 51,25 | 111,23 | 0 |
| POST /requests | 1.674 | 56,65 | 81,18 | 89,56 | 111,30 | 0 |
| Total | 10.027 | 24,78 | 64,24 | 79,86 | 666,65 | 0 (0 %) |

El objetivo local de p95 inferior a 2 s se cumple en la mezcla y en cada operación. La escritura fue la ruta más lenta de la muestra. Incluye consultas de sesión y catálogo, búsqueda de clave e inserción. El ensayo mide el tiempo extremo a extremo y deja sin aislar el costo de cada etapa. Una primera corrida también obtuvo p95 inferior a 2 s. La latencia WAN, el volumen histórico, HTTPS, el arranque en frío y otra topología requieren medición en staging autorizado.

## Reproducción

Desde la raíz, compila con `npm.cmd run build` y usa otra base y otro puerto que desarrollo. PowerShell y la imagen local `mongo:7`:

```powershell
$testId = docker run -d --rm --pull never --label fixgo.qa=performance --publish '127.0.0.1::27017/tcp' --tmpfs /data/db --tmpfs /data/configdb mongo:7
if ($LASTEXITCODE -ne 0 -or $testId -notmatch '^[a-f0-9]{64}$') { throw 'MongoDB temporal no disponible' }
try {
  $binding = docker port $testId 27017/tcp
  if ($binding -notmatch '^127\.0\.0\.1:[0-9]+$' -or $binding -eq '127.0.0.1:27017') { throw 'Puerto de pruebas inválido' }
  $ready = $false
  for ($i=0; $i -lt 20; $i++) {
    $ping = docker exec $testId mongosh --norc --quiet --eval 'db.adminCommand({ping:1}).ok'
    if ($LASTEXITCODE -eq 0 -and $ping -eq '1') { $ready = $true; break }
    Start-Sleep -Milliseconds 300
  }
  if (-not $ready) { throw 'MongoDB temporal sin conexión' }
  $env:FIXGO_TEST_MONGODB_URI = "mongodb://$binding/fixgo_test_$([guid]::NewGuid().ToString('N'))"
  node backend/tests/performance/ordinary-api.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Falló el ensayo RNF-007' }
} finally {
  if ((docker inspect --format '{{index .Config.Labels "fixgo.qa"}}' $testId) -eq 'performance') { docker stop $testId | Out-Null }
}
```
