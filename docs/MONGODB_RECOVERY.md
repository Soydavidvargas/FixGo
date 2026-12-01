# Recuperación de MongoDB de desarrollo

Ejecuta los comandos desde la raíz de FixGo con PowerShell 7 y Docker Desktop. Compose usa `mongo:7`, el contenedor `fixgo-mongodb` y el volumen `fixgo_fixgo_mongodb_data` en `127.0.0.1:27017/fixgo`. La política de reinicio es `unless-stopped`. Las pruebas usan `FIXGO_TEST_MONGODB_URI`, otro puerto y una base `fixgo_test_<32hex>`.

## Respaldo y verificación

Detén las escrituras del backend durante el respaldo para obtener una copia coherente de la instancia local. Los archivos quedan en una carpeta privada de tu perfil de Windows, junto a su SHA-256. El respaldo puede contener datos personales y hashes de contraseñas.

```powershell
$backup = ./scripts/mongodb-recovery.ps1 -Action Backup
$check = ./scripts/mongodb-recovery.ps1 -Action Restore -Archive $backup.Archive
$check.Collections | Format-Table
```

La segunda orden verifica SHA-256, restaura exclusivamente `fixgo.*` en un volumen nuevo `fixgo-restore-…` y consulta los conteos y los índices. El contenedor temporal se retira y el volumen queda disponible para una eventual recuperación. Compara la salida con los conteos e índices esperados antes de autorizar su uso.

## Recuperación de desarrollo

Con autorización del propietario, detén solo el backend y el servicio `mongodb` de FixGo. Conserva el volumen anterior. Configura un override local de Compose que declare `fixgo_mongodb_data` como volumen externo con el nombre exacto de `$check.Volume`. Confirma con `docker compose -p fixgo -f docker-compose.yml -f <override> config` que el volumen validado apunta a `/data/db` y que el puerto sigue en loopback. Arranca únicamente `mongodb` con esa configuración y verifica salud, catálogo y autenticación antes de volver a permitir escrituras.

Para un entorno nuevo sin historial, ejecuta `docker compose -p fixgo up -d --pull never --wait mongodb`, configura el backend con un `.env` local excluido de Git y ejecuta `npm run seed`. Aprovisiona el administrador con `npm run create-admin` y variables `ADMIN_*` de proceso. Mantén `GEMINI_ENABLED=false` mientras la integración esté aplazada.
