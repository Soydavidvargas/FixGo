# Flujo preparado para Sprint 2

Este documento no autoriza iniciar el desarrollo. Cuando se asigne una tarea, consultar SRS, TRD y OpenAPI, identificar PB y criterios, revisar dependencias y acordar archivos y rama. Diseñar pruebas de regresión antes de implementar y registrar evidencia real de fallo y éxito cuando exista infraestructura de pruebas.

1. PB-06–PB-08: base API y persistencia, sesión revocable, control de roles y propiedad, perfiles y catálogo.
2. PB-09: transiciones condicionales atómicas, historial y permisos por actor.
3. PB-10: Gemini solo en servidor, validación de salida, plazo total de 15 segundos y alternativa manual; usar dobles en pruebas.
4. PB-11: verificar contrato, documentación y pruebas API. Revisar roles, IDOR, logout, usuario desactivado, datos privados, concurrencia y referencias.

Ejecutar lint, typecheck, tests y build según scripts que existan; informar ausencias o fallos. No afirmar cobertura ni ejecución inexistentes. Reviews y administración se planifican según el sprint asignado y contrato; no ampliar alcance sin aprobación. Ningún despliegue o recurso externo sin autorización.
