# ECC en FixGo

La instalación existente declara ECC 2.2.3, perfil `minimal`, destino `antigravity-project` en `.agents`; el registro local no identifica commit de origen. Se conserva sin reinstalar y Codex reconoce las skills locales en esta sesión. No hay evidencia de instalación del plugin nativo `ecc@ecc`.

El inventario local tiene 48 skills con `SKILL.md`. La comparación de las 387 operaciones del registro con sus hashes no encontró archivos ausentes ni modificados. Esto verifica integridad frente al registro local, no autenticidad frente al repositorio oficial ni ejecución completa. El registro se excluye de Git porque contiene rutas absolutas locales; no se borra.

No se activaron hooks, MCP, memoria externa ni servicios externos. La presencia de archivos de instrucciones sobre hooks no demuestra que estén habilitados. Las skills son instrucciones: su detección y lectura no prueban que todas sus herramientas o ejemplos funcionen en Codex o Antigravity. No ejecutar instaladores ni ejemplos sin comprobar contexto y autorización.

Git está inicializado en la raíz de FixGo, rama `main`, sin commits. Antes del primer commit revisar el contenido preparado, especialmente `.agents`, y su licencia y procedencia. No incluir credenciales ni datos personales. `.env.example` contiene valores de ejemplo; `.env` y `.env.*` están ignorados salvo ese archivo.
