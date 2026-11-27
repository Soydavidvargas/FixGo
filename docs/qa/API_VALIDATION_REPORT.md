# Informe de validación API

## Auditoría de aceptación del 27 de noviembre de 2026

| Revisión | Éxitos comprobados por HTTP | Errores conformes muestreados | Observación |
| --- | --- | --- | --- |
| `develop@7e7ebe0` | 29 de 29 | 400, 401, 403, 404, 409, 429 y 500 | Una escritura real devolvió 413 al superar 32.768 bytes UTF-8. El contrato carece de esa respuesta. |
| Candidato `871eb82` | 29 de 29 | 400, 401, 403, 404, 409, 413, 429 y 500 | Las 13 operaciones con cuerpo JSON declaran 413 con el esquema Error. Las 21 operaciones protegidas devolvieron 401 sin cookie. El documento tiene 45 líneas con texto mal codificado. |

Swagger CLI aceptó la estructura de ambas revisiones. La auditoría HTTP ejecutó la aplicación compilada con Supertest, MongoDB aislado y Ajv 8.20.0, con referencias locales resueltas. Verificó estado, tipo de contenido, cabeceras declaradas y cuerpo. El candidato permanece pendiente de integración. [Auditoría de aceptación](SPRINT2_ACCEPTANCE_REVIEW.md).

## Evidencia histórica de preflight

CODEX-02 · 27 de noviembre de 2026 · OpenAPI 3.0.3

El archivo observado tiene SHA-256 `4D039DE5AEB0C8BD70F3B95639418AD2E601C080D39D361652162B0B5558466B`. La revisión de los resultados y reglas de negocio consta en el [informe de contrato](API_CONTRACT_REVIEW.md).

| Verificación | Evidencia y resultado |
| --- | --- |
| Lectura estructural en Node con YAML 2.9.1 y claves únicas | Cero errores y advertencias. 24 rutas, 29 operaciones, 23 esquemas, 246 ocurrencias de referencias locales resolubles y ocho declaraciones requeridas de parámetros de ruta. |
| Aserciones sobre inventario | IDs de operación únicos, prefijo /api/v1, roles declarados, seguridad pública/protegida coherente, trazas de requisitos, un código de éxito por operación y Error referenciado en todos los errores declarados. Coincidencia documental de operaciones y roles con el anexo TRD. |
| Aserciones sobre IA | AIInput obligatorio y descripción de 10–1000 caracteres. AIResult requiere sus tres campos y admite categoryId null. |
| Ajv 8.20.0 aplicado a esquemas locales y códigos declarados | Se aceptaron 3 fixtures sintéticos de Health, Error y AIResult. Se rechazaron 5 fixtures con código sin declarar, campo extra, tipo incorrecto o campo requerido ausente. |
| Supertest de infraestructura | La suite existente verificó salud 200 y 500 con doble, respuestas de error y publicación del documento. Su comprobación de salud comparó código y campos. La revisión estructural del YAML y las comprobaciones con Ajv se ejecutaron por separado. |

El alcance de la validación ejecutada es la estructura, referencias y muestras descritas. Quedan pendientes la validación integral mediante un validador OpenAPI 3.0, la conformidad de los cuerpos y headers reales por operación y las reglas de privacidad, autorización y estado que requieren pruebas de comportamiento. La copia revisada montaba una de las 29 operaciones del contrato, GET /health. El 413 de la infraestructura y el significado preciso del 500 de salud están en OAS-05, OAS-06 y OAS-15. [Especificación OpenAPI 3.0.3](https://spec.openapis.org/oas/v3.0.3.html).
