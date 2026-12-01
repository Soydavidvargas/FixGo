# FixGo · Handoff de idempotencia para Antigravity

El Sprint 3 cerró condicionalmente en `develop@e8c12c5`. La entrega de backend y QA sigue en `sprint4/backend-release`. El formulario de `NewRequestPage` se conserva. La ruta funcional ya envía un UUID mediante `Idempotency-Key` y mantiene el historial como salida ante resultado incierto.

Si la UI incorpora «Recuperar confirmación», conecta la acción a `requestsApi.create(input, idempotencyKey)` con el cuerpo validado y el UUID del envío original, ambos en memoria de la sesión actual. La recuperación es explícita y solo para ese intento. Desecha referencias al cerrar sesión. Conserva el enlace al historial y evita persistir dirección o descripción en el navegador. El 201 conserva el mismo ID y el estado inicial. Para el estado actual consulta `GET /requests/{id}`. Un 409 por vencimiento o conflicto conduce al historial; un alta distinta requiere una confirmación y una clave nueva.

Para producción, prepara un proxy HTTPS del sitio Vercel hacia Render para `/api/*` y usa `VITE_API_BASE_URL=/api/v1`. Coordina las reglas de proxy, el origen permitido y la verificación de cookies con el [manual técnico](../../SPRINT4_RELEASE_RUNBOOK.md). Gemini sigue deshabilitado.
