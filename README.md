# FixGo
Plataforma colombiana de servicios a domicilio. Sprint 1: paquete de especificación, no aplicación ejecutable.

## Documentación
- docs/FixGo_SRS_v1.0.pdf: requisitos originales.
- docs/FixGo_TRD_v1.0.pdf: decisiones técnicas propuestas.
- docs/FixGo_Mockups_v2.0.pdf y DESIGN.md: referencia visual.
- openapi.yaml: contrato REST.
- AGENTS.md: reglas para agentes.

## Inicio previsto (Sprint 2)
1. Crear repositorio Git y copiar este paquete a su raíz.
2. Instalar Node.js LTS, npm y MongoDB local o Atlas.
3. Crear workspaces frontend y backend; generar package.json y lockfile.
4. Copiar .env.example a .env, configurar URI, secreto aleatorio y modelo Gemini disponible. No subir .env.
5. Configurar proxy Vite /api al backend; en producción proxy mismo origen HTTPS.
6. Una vez creados los scripts: npm ci, npm run seed, npm run dev, npm run test, npm run build. Estos comandos son objetivos, todavía no existen en este paquete.

## Estructura prevista
frontend/src/{pages,components,services,layouts}; backend/src/{routes,controllers,services,models,middlewares,validators}; docs/; tests/.

## Flujo MVP
Registro -> categoría IA/manual -> técnico -> solicitud -> aceptación -> ejecución -> finalización -> calificación.

## Estado
No se ha creado repositorio remoto, backend, base de datos ni despliegue. Revisar TRD y contrato antes de programar.
