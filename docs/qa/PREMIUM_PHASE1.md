# FixGo Premium · Prototipo funcional

**Base:** `bb14713` · **Rama:** `redesign/premium-ui` · **Fase:** 1, para revisión del Product Owner.

**Vista previa local:** [Inicio](http://127.0.0.1:5175/) · [Catálogo](http://127.0.0.1:5175/services). El catálogo enlaza a los perfiles ficticios de la instancia aislada.

## Comparación visual y alcance

La primera imagen adjunta orientó el escritorio: retrato protagonista, titular de lectura inmediata y búsqueda visible. La segunda fue la referencia principal: superficies lavanda, buscador redondeado, tarjetas pastel con fotografías, categorías ilustradas y navegación inferior. Se inspeccionaron las seis vistas pertinentes del PDF Stitch y se comparó la entrega con las capturas previas de FixGo. El perfil conserva una cabecera ilustrada con iniciales porque la API no publica fotos. La acción de solicitar es un enlace accesible. No se incorporaron descuentos, precios, galerías, soporte permanente ni otras promesas sin respaldo.

La [matriz de 26 interfaces](SPRINT3_VISUAL_ACCEPTANCE.md#2-matriz-completa-de-las-26-interfaces-de-google-stitch-fxg-ux-001) identifica las 19 rutas originales. Esta entrega cubre 06 (marca pública), 11 y 25 (catálogo y búsqueda de técnicos), 14 (perfil público), 17 (componentes del marketplace) y 26 (inicio). Las 20 referencias restantes corresponden a la siguiente fase. El contenido de login, registro y paneles conserva sus pantallas y lógica. La cabecera y el pie compartidos de las rutas públicas adoptan la marca de la fase 1.

| Pantalla | Escritorio · 1440 px | Móvil · 390 px |
| --- | --- | --- |
| Inicio | [Captura](premium-evidence/inicio-1440.jpg) | [Captura](premium-evidence/inicio-390.jpg) |
| Catálogo | [Captura](premium-evidence/catalogo-1440.jpg) | [Captura](premium-evidence/catalogo-390.jpg) |
| Perfil | [Captura](premium-evidence/perfil-1440.jpg) | [Captura](premium-evidence/perfil-390.jpg) |

## Recursos de la interfaz

- `frontend/public/premium/hero-{640,1200}.webp`: fotografía ilustrativa original generada con ImageGen integrado. Prompt visual: retrato de un profesional colombiano con taladro en un taller doméstico lavanda, con luz de ventana y sin marcas.
- `electricidad.webp`, `plomeria.webp`, `mantenimiento.webp`: tres recortes de un tríptico generado con ImageGen integrado. Prompt visual: un electricista con herramientas aisladas, un plomero ajustando conexiones y un profesional trabajando en un gabinete, en ambientes verde, azul y albaricoque.
- Las fotografías fueron creadas para FixGo. No se importaron fotografías, marcas ni licencias de bancos externos. Retratan a personas ficticias y solo se usan como ilustración de oficios. Su uso se rige por los términos del generador. Las ilustraciones SVG, el avatar tipográfico y el fondo de perfil se crearon en el frontend. Los iconos provienen de Lucide, dependencia existente.
- Los cinco WebP suman 248,9 KiB en disco. Inicio solicita una variante del retrato según el ancho. Las imágenes de tarjetas cargan de forma diferida. La interfaz utiliza fuentes locales.

## Verificación

| Comprobación | Resultado |
| --- | --- |
| Instalación desde lockfile | `npm ci --offline --no-audit --no-fund` aprobada. Windows bloqueó los enlaces en el primer intento. Se repitió con permiso para crearlos. |
| Frontend | `lint:frontend`, `typecheck:frontend`, `build:frontend` y 71/71 pruebas. Integración real con MongoDB aislado. Cobertura de líneas 82,61 %, ramas 72,59 %. |
| Backend | `lint`, `typecheck`, `build` y 115/115 pruebas con `FIXGO_VERIFY_SPRINT2_BACKEND_FIXES=1`, MongoDB aislado y Gemini deshabilitado. Cobertura de líneas 87,71 %, ramas 83,12 %. Incluye validación de las 29 operaciones OpenAPI. |
| Chromium | 18 comprobaciones de composición, tres rutas a 360, 390, 768, 1024, 1440 y 1920 px. Un encabezado principal por vista, cero desbordamientos en zonas críticas y cero imágenes rotas. |
| Recorrido en navegador | Enlace de salto, foco visible, Escape y devolución de foco, búsqueda sin tilde, filtro geográfico contra API real, perfil, paso por login, retorno al formulario manual y navegación móvil de cliente. La página solo hizo solicitudes HTTP al origen local. |
| Contraste medido | Texto principal 16,30:1, secundario 7,11:1 y enlaces 6,41:1 sobre el lienzo. Blanco sobre los dos extremos del degradado 6,20:1 y 5,92:1. El foco sobre lavanda dio 6,23:1. |
| Build producción · antes y después | JS inicial comprimido 163,72 → 164,92 kB. CSS inicial comprimido 8,07 → 11,63 kB. Se mantienen los módulos diferidos de cliente, técnico y administración. |

La prueba de navegador usa la API y MongoDB con cuentas de demostración. La búsqueda por texto recorre el catálogo recibido, mientras la búsqueda de técnicos conserva los parámetros de especialidad y ubicación de OpenAPI. Se mantienen sesiones HttpOnly y guardas de ruta. No se ejercitó Gemini real. Las capturas y el contraste puntual no certifican WCAG 2.2 AA ni sustituyen mediciones móviles de campo. La Fase 2 queda pendiente de aprobación visual explícita.
