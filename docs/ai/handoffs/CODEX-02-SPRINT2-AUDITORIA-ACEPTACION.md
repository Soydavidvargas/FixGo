# Handoff CODEX-02 de auditoría de aceptación

27 de noviembre de 2026 · Sprint 2 · Worktree `sprint2/qa-ai`.

- **Commit base** `7e7ebe0` en `develop`.
- **Pruebas independientes** `8fa30fe`. Cobertura del último ADMIN y su sesión, cookie de producción, límite UTF-8 y criterios para revisar concurrencia, declaración 413 y municipio inexistente.
- **Commit revisado** `871eb82` de Antigravity. Se archivó para ejecutar el candidato sobre una copia aislada con MongoDB efímero. El worktree de Antigravity se usó solo para consultas Git.
- **Base**. `npm ci`, lint, typecheck y build pasaron. 95 pruebas aprobadas y 3 reservadas para el candidato. Cobertura 87,00% líneas y 80,42% ramas.
- **Candidato**. `npm ci`, lint, typecheck y build pasaron. 102 pruebas aprobadas, 1 fallida por RF-008. Cobertura 87,23% líneas y 81,51% ramas. Las 29 operaciones y los ocho códigos de error muestreados pasaron la verificación de esquema. La prueba 413 y la concurrencia ordinaria pasaron.
- **Hallazgos abiertos**. El lease carece de protección ante vencimiento durante una mutación. DIVIPOLA acepta un municipio inexistente. OpenAPI contiene 45 líneas con codificación dañada. Se retuvo la integración a develop.
- **Gemini**. El usuario dejó pendiente la prueba real. Siguen pendientes la confirmación de revocación, la clave nueva en el backend privado y la verificación de la cuota del proyecto.

Antigravity debe entregar una revisión del invariante administrativo, restaurar OpenAPI y cerrar la validación del padrón conforme a la decisión de alcance. CODEX-02 reactivará la suite independiente en ese commit y volverá a verificar la aceptación. [Evidencia, responsables y dictamen](../../qa/SPRINT2_ACCEPTANCE_REVIEW.md) · [Matriz de 54 requisitos](../../qa/TRACEABILITY_MATRIX.md).
