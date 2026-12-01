# FixGo · Handoff técnico para Antigravity

La base es el `develop` local con el candidato técnico `5213b88` y su consolidación documental. Incluye los ajustes visuales `ee29d34`. Comprueba `git rev-parse --short develop` y sincroniza tu rama con `git merge --ff-only develop` únicamente si tu historial lo permite y el worktree está limpio. Si diverge, conserva tus commits y revisa el delta antes de integrar.

La consolidación aprobó lint, typecheck y build de ambos workspaces, 115 pruebas de backend, 70 de frontend y los tres recorridos Chromium. La cobertura de líneas fue 87,71 % en backend y 81,80 % en frontend. La carga local anterior sigue aplicando al mismo árbol de código.

El formulario conserva el diseño existente y genera una clave por intento. Después de una respuesta incierta dirige al historial. Si se añade recuperación explícita, reutiliza en memoria la clave y el cuerpo original según el [contrato de idempotencia](CODEX-SPRINT4-IDEMPOTENCIA.md). El frontend debe usar `/api/v1` a través del proxy de mismo origen. [Checklist de publicación](../../SPRINT4_RELEASE_RUNBOOK.md#checklist-de-publicación)

## Requisitos aún no verificados

| ID | Estado y evidencia local | Dependencia y criterio de aceptación |
| --- | --- | --- |
| RNF-002 | Parcial. Cookies seguras verificadas con configuración de producción local. | Operación y Antigravity necesitan staging HTTPS con Vercel, Render y Atlas autorizados. QA debe comprobar cookie de mismo origen, TLS, guard de origen, revocación y flujos reales del navegador. |
| RNF-013 | Parcial. Consentimiento registrable, direcciones por rol y alcance técnico cubiertos. | El responsable de datos, Operación y asesoría jurídica deben aprobar aviso, conservación, atención de titulares y transferencias. Probar el procedimiento con datos ficticios. |
| RN-011 | Parcial. Confirmación manual y recomendación simulada verificadas. | Depende de RF-011. Tras habilitación autorizada, verificar que el cliente pueda confirmar o cambiar la categoría antes de crear una solicitud. |
| RNF-010 | Pendiente. Hay evidencia de encabezados, nombres accesibles y responsive. | Antigravity y QA necesitan auditar WCAG 2.2 AA en las rutas clave con teclado, foco, contraste y lector de pantalla. Registrar y corregir barreras. |
| RF-011 | Bloqueado. El proveedor se cubrió con mocks. | Product Owner debe autorizar una clave privada nueva y una prueba con cuota aprobada. QA debe comprobar en un entorno aislado que el proveedor recomienda una categoría activa o pide aclaración. |
| RNF-005 | Bloqueado. El frontend carece de acceso a la clave del proveedor. | Product Owner debe confirmar revocación de la clave anterior y aprovisionar la nueva solo en el backend privado si se aprueba Gemini. Verificar exclusión de bundles, Git, respuestas y logs. |

Gemini permanece deshabilitado. La aceptación local cubre 48 de los 54 requisitos. [Matriz de trazabilidad](../../qa/TRACEABILITY_MATRIX.md)
