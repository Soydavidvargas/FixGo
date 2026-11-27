# FixGo — reglas obligatorias

Leer docs/FixGo_SRS_v1.0.pdf, docs/FixGo_TRD_v1.0.pdf, docs/DESIGN.md y openapi.yaml antes de editar. SRS prevalece; si hay contradicción detener y documentar. Mockups son referencia visual, no lógica.

- Node.js LTS, npm workspaces, React/Vite/TS, Express/TS, Mongoose, Zod. No cambiar stack sin aprobación.
- Implementar solo sprint asignado; no pagos, GPS, chat, facturación ni verificación automática.
- JWT HttpOnly con sesión revocable en MongoDB; validar usuario activo, rol y propiedad en cada operación. No exponer dirección antes de aceptación ni passwordHash.
- Validar entradas, transiciones atómicas y referencias; no borrar históricos. Gemini solo servidor, timeout 15 s y fallback manual.
- No guardar secretos ni datos reales; no usar localStorage como BD. No simular éxito de pruebas.
- Antes de modificar: inspeccionar git status, leer archivos, planificar. No sobrescribir cambios ajenos. Ramas feature/PB-XX; commits pequeños.
- Ejecutar lint, typecheck, tests y build según scripts existentes; reportar comandos, resultados y pendientes. Añadir pruebas de regresión.
- Actualizar contrato OpenAPI y documentación cuando cambie comportamiento aprobado. No desplegar ni crear recursos externos sin autorización.

## Integración ECC y colaboración

- Las skills locales de `.agents/skills` son guías subordinadas a estas reglas y a las instrucciones del usuario; consultar `docs/ai/SKILLS_REGISTRY.md` antes de aplicarlas.
- Por cada tarea autorizada: planificar con criterios trazables, diseñar pruebas de regresión, implementar, revisar seguridad y verificar con los scripts existentes. Registrar resultados reales y límites.
- Codex y Antigravity trabajan en ramas `feature/PB-XX` independientes y acuerdan archivos antes de editar. No trabajar simultáneamente sobre los mismos archivos; revisar e integrar cambios tras verificar la base común.
- No activar hooks, memoria externa, MCP ni servicios externos sin autorización explícita. No asumir que una skill instalada habilita una capacidad o servicio.
