# Sprint 3 · Revisión de la entrega frontend

La Fase 0 se conserva en `ee26d2d`. El handoff de Antigravity describe la infraestructura de `sprint3/frontend-ui@acfa9b9` y asigna a Codex el cliente HTTP, el proveedor de sesión y los servicios y hooks de catálogo. En la revisión, `develop` continúa en `3a2fdf4` y todavía no contiene el candidato.

## Contratos que deben acordarse antes de conectar las vistas

| Contrato | Evidencia y acción |
| --- | --- |
| Perfil público | `GET /technicians` y `GET /technicians/{id}` devuelven `Technician` con `id` y `name`. `id` es el identificador del usuario. OpenAPI y el backend permiten que falten los datos profesionales cuando el perfil aún no existe. El DTO provisional pide `userId`, `ratingAverage` y `reviewCount`. Acordar con Antigravity el uso de `id`, el estado de perfil incompleto y la visualización de reseñas mediante `GET /technicians/{id}/reviews`. La página de reseñas no proporciona un total global. |
| Campos opcionales | `User.email`, `Category.description`, `Service.description` y campos de `Review` son opcionales según OpenAPI. Los servicios de Codex conservarán esa opcionalidad. Las vistas necesitan un estado vacío o un valor de presentación cuando un campo falte. |
| Sesión | `App` acepta `authValue` y las guardas existentes usan `AuthContext`. El arranque del candidato todavía pasa el valor por defecto. Coordinar el montaje del proveedor real y el tratamiento de errores de cierre con quien mantiene `main.tsx` y `DashboardLayout.tsx`. Cerrar sesión solo tras `204` o tras comprobar que la sesión terminó; una respuesta de red o de servidor requiere un estado recuperable. |
| Vistas | `/login`, `/register`, `/services` y `/technicians/:id` todavía muestran `PlaceholderPage`. Los hooks no sustituyen la entrega visual. Acordar firmas para conectar formularios, estados de carga/error y resultados. |

## Secuencia al recibir la integración autorizada

1. Verificar que el candidato está en `develop` y traerlo a `sprint3/frontend-integration`, conservando `ee26d2d`. Confirmar con Antigravity los puntos de montaje y las correcciones del contrato.
2. Implementar el transporte tipado bajo `frontend/src/lib/` con `VITE_API_BASE_URL`, `credentials: 'include'`, abortos y tratamiento de estados por OpenAPI. Conectar el proveedor de sesión y exponer operaciones de registro, login, logout y recuperación. El backend conserva la decisión de acceso; no persistir JWT.
3. Entregar servicios y hooks para categorías, servicios, búsqueda por especialidad y DIVIPOLA, perfil y reseñas públicas. Mantener los códigos geográficos como cadenas y la selección manual independiente de Gemini.
4. Ejecutar lint, typecheck, build, pruebas unitarias y un recorrido de integración HTTP con la capa frontend real y MongoDB efímero. El primer recorrido cubre registro, sesión, permisos, revocación, catálogo, búsqueda y perfil. Registrar cobertura y verificar las vistas disponibles sin sobrescribir componentes visuales.
