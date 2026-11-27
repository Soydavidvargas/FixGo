# Preparación para una prueba real de Gemini

27 de noviembre de 2026 · PB-10 · Consulta de documentación pública. La ejecución real requiere autorización específica y verificación del proyecto.

## Modelo y configuración

**Modelo propuesto**. `gemini-3.1-flash-lite` es estable, admite texto y salida estructurada, y está orientado a tareas de clasificación de baja latencia. Google lista Colombia entre las regiones disponibles. La habilitación del modelo y la capacidad efectiva se verifican en el proyecto elegido. [Ficha del modelo](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) · [Regiones](https://ai.google.dev/gemini-api/docs/available-regions).

| Variable de servidor | Configuración prevista |
| --- | --- |
| `GEMINI_API_KEY` | Clave de autorización del proyecto de prueba, inyectada como secreto del proceso. |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite` para el piloto autorizado. |
| `AI_TIMEOUT_MS` | `15000` por defecto y máximo. El valor disponible para el servicio se reduce por tiempo ya consumido en la solicitud. |

El backend fija `@google/genai` 3.6.1 en el workspace. Usa `GoogleGenAI` con la clave explícita y `enterprise: false`, `models.generateContent`, `application/json` y `responseJsonSchema`. El proveedor recibe texto minimizado y únicamente ID y nombre de categorías activas. No se habilitan herramientas. El SDK tiene un intento y recibe `AbortSignal`. La cancelación local acota la respuesta de FixGo. Si Google recibió la solicitud, la cancelación local puede generar consumo. La salida pasa por validación Zod, comprobación de pertenencia y proyección local. Una clave o modelo en blanco deja el proveedor deshabilitado. [SDK de Google](https://ai.google.dev/gemini-api/docs/libraries) · [Salida estructurada](https://ai.google.dev/gemini-api/docs/structured-output).

## Cuota y costos

- Google publica entrada y salida sin costo para este modelo en la capa gratuita elegible. Los cupos efectivos dependen de proyecto, modelo y nivel. Revisar RPM, TPM de entrada y RPD del proyecto en AI Studio antes de autorizar la prueba. Los cupos se agrupan por proyecto y los RPD se reinician a medianoche del Pacífico. La suscripción Google AI Pro no se usa como evidencia de cuota de API. [Cuotas](https://ai.google.dev/gemini-api/docs/rate-limits) · [Facturación](https://ai.google.dev/gemini-api/docs/billing).
- Precio estándar publicado en nivel de pago, **USD 0,25 por millón de tokens de entrada de texto** y **USD 1,50 por millón de salida**, incluyendo tokens de razonamiento. Ejemplo ilustrativo para mil solicitudes de 500 tokens de entrada y 100 de salida, USD 0,275 a esos precios. El consumo real depende del catálogo, instrucciones y tokens contabilizados. [Precios de Gemini 3.1 Flash-Lite](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite).
- La capa gratuita tiene términos de tratamiento específicos. Solo usar fixtures sintéticos en la futura prueba autorizada. Revisar términos y tratamiento antes de enviar tráfico de usuarios. [Términos de Gemini](https://ai.google.dev/gemini-api/terms).

## Configuración segura tras autorización

1. El responsable selecciona un proyecto de pruebas en Google AI Studio. Confirma modelo, nivel de facturación, cuota efectiva y presupuesto aceptado antes de generar tráfico.
2. Crear una clave de autorización en ese proyecto bajo una cuenta de servicio dedicada con privilegio mínimo. Confirmar la restricción a Generative Language API. Aplicar una restricción de origen por IP si la salida es estable y compatible con el entorno. Mantener claves separadas por entorno. [Guía de claves de Gemini](https://ai.google.dev/gemini-api/docs/api-key).
3. Inyectar la clave desde el gestor de secretos en `GEMINI_API_KEY` del servidor. Para un entorno local autorizado, usar un archivo `.env` ignorado en el directorio de trabajo del proceso, o una variable de proceso inyectada sin escribir el valor en el historial de shell. Mantenerla fuera del frontend, archivos versionados, logs, capturas y mensajería. Rotar y revocar la clave anterior ante una exposición.
4. Proponer a Antigravity documentar el modelo de piloto junto a las variables actuales de `.env.example` y mantener vacío el valor de la clave. El archivo ya declara las tres variables. Este handoff prepara la coordinación.
5. Tras la autorización específica, ejecutar una descripción sintética y capturar solo modelo configurado, estado, duración, forma de respuesta y uso agregado si está disponible. Confirmar la salida manual simulando un fallo local y contabilizar el intento real en el proyecto autorizado.
