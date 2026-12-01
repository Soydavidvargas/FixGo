# Sprint 3 · Entrega de integración técnico

Las vistas `a62e53b` de Antigravity están conectadas en `sprint3/frontend-integration`. `frontend/src/app/technicianRoutes.tsx` conserva los componentes visuales y su contrato de props.

- `useTechnicianProfile` y `technician.api.ts` consultan y guardan el perfil profesional, especialidades activas, disponibilidad, biografía y experiencia. El cambio rápido de disponibilidad requiere un perfil que ya cubra los campos obligatorios de `PUT /technicians/me`.
- `useTechnicianRequest` expone el detalle, las acciones disponibles y su resultado. Solamente el asignado puede aceptar o rechazar una solicitud pendiente, iniciar una aceptada y finalizar una en curso. Un técnico no disponible puede continuar trabajos ya aceptados. El historial paginado reúne finalizadas, rechazadas y canceladas conservando el orden de la API.
- La vista usa la dirección proyectada por el backend y comprueba que la solicitud se haya aceptado antes de mostrarla. El panel muestra las reseñas públicas individuales del técnico. El endpoint público omite la relación con la solicitud.

La prueba HTTP y Chromium verificaron la restricción de acciones, la dirección oculta antes de aceptar, la ejecución hasta finalizar y la reseña pública. El recorrido reproducible se describe en el [handoff cliente](CODEX-SPRINT3-CLIENTE.md).
