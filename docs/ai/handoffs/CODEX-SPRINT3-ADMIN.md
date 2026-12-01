# Sprint 3 · Entrega de integración administrativa

Las vistas `2135d00` de Antigravity quedaron conectadas por `frontend/src/app/adminRoutes.tsx` en `sprint3/frontend-integration`. La entrega interna completa queda pendiente de revisión antes de integrar en `develop`.

- `useAdminModule.ts` y `admin.api.ts` conectan los cuatro indicadores documentados, usuarios, activación y desactivación, categorías, servicios y supervisión de solicitudes. La API de usuarios pagina. Los filtros de rol y estado se aplican a los registros de la página cargada. El backend aplica los filtros de estado y categoría para solicitudes.
- Los cambios de catálogo usan alta y actualización. Las desactivaciones preservan los registros. Un fallo de guardado conserva el formulario y muestra el error en el diálogo. Una cuenta desactivada pierde su sesión. Ante un `409 LAST_ADMIN_PROTECTED`, se conserva el administrador activo y se recarga la lista.
- La prueba HTTP verificó el rechazo sin rol, altas, cambios de catálogo, filtros de elementos activos, protección del último ADMIN y revocación. Chromium verificó métricas reales, desactivación y salida del cliente revocado.

## Verificación de la rama

Pasaron lint, typecheck y build de frontend y build de backend. Vitest aprobó 64 pruebas en 11 archivos, incluidas 5 pruebas HTTP con MongoDB aislado. Cobertura de líneas 76,77 % y ramas 67,24 % del frontend ampliado. El recorrido Chromium de los tres roles se ejecutó aparte y no cuenta en esa cobertura. Vite advierte que el paquete principal supera 500 kB minificados. Gemini permaneció deshabilitado.
