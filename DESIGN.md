---
name: FixGo Service System
colors:
  surface: '#f9f9ff'
  surface-dim: '#d2daef'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f1f3ff'
  surface-container: '#e8eeff'
  surface-container-high: '#e0e8fd'
  surface-container-highest: '#dbe2f8'
  on-surface: '#141c2b'
  on-surface-variant: '#3d4947'
  inverse-surface: '#293041'
  inverse-on-surface: '#ecf0ff'
  outline: '#6d7a77'
  outline-variant: '#bcc9c6'
  surface-tint: '#006a61'
  primary: '#00685f'
  on-primary: '#ffffff'
  primary-container: '#008378'
  on-primary-container: '#f4fffc'
  inverse-primary: '#6bd8cb'
  secondary: '#006b5f'
  on-secondary: '#ffffff'
  secondary-container: '#62fae3'
  on-secondary-container: '#007165'
  tertiary: '#006194'
  on-tertiary: '#ffffff'
  tertiary-container: '#007bb9'
  on-tertiary-container: '#fdfcff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#89f5e7'
  primary-fixed-dim: '#6bd8cb'
  on-primary-fixed: '#00201d'
  on-primary-fixed-variant: '#005049'
  secondary-fixed: '#62fae3'
  secondary-fixed-dim: '#3cddc7'
  on-secondary-fixed: '#00201c'
  on-secondary-fixed-variant: '#005047'
  tertiary-fixed: '#cce5ff'
  tertiary-fixed-dim: '#93ccff'
  on-tertiary-fixed: '#001d31'
  on-tertiary-fixed-variant: '#004b73'
  background: '#f9f9ff'
  on-background: '#141c2b'
  surface-variant: '#dbe2f8'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  title-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.025em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-tablet: 1.5rem
  gutter-desktop: 2rem
  margin: 1rem
  margin-tablet: 2rem
  margin-desktop: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style
The design system establishes a high-trust, modern, and reliable digital atmosphere for on-demand home maintenance services in Colombia. Tailored for urban homeowners, tenants, and verified technicians across cities like Bogotá, Medellín, and Cali, the visual direction merges startup utility with institutional credibility.

The aesthetic philosophy adheres to **Modern Minimalism with Tactile Precision**, drawing direct compatibility from Tailwind CSS and shadcn/ui architectures. Interface elements avoid distracting multi-colored gradients, hyper-glossy skeuomorphism, and heavy decorative blurs. Instead, visual quality is communicated through deliberate typographic hierarchy, crisp 1px structural borders, ample whitespace, and focused interactive states that promote absolute clarity during high-friction interactions (e.g., booking an emergency plumber, reviewing technician qualifications, and verifying COP transactions).

## Colors
The color architecture relies on a crisp slate foundation paired with deep teal tones to foster authority and calm during stressful household emergencies.

- **Primary (`#0D9488` / Teal 600):** Anchor tone for primary call-to-actions, active navigation markers, and verified credibility badges. Delivers full WCAG AA compliance against white and Slate 50 surfaces.
- **Secondary / Accent (`#2DD4BF` / Teal 400):** Used sparingly for interactive highlights, focus rings, subtle status pills, and celebratory micro-interactions.
- **Tertiary / Info (`#0284C7` / Sky 600):** Dedicated to technical details, live GPS status feeds, and service progress indicators.
- **Neutral Foreground (`#101827` / Slate 900):** High-contrast base for primary typographic assets, icon strokes, and deep structural surfaces.
- **Background & Canvas (`#F8FAFC` / Slate 50):** Off-white base canvas reducing eye strain during task management.
- **Surface & Cards (`#FFFFFF`):** Elevated crisp content containers framed with hairline borders (`#E2E8F0` / Slate 200).
- **Feedback & Semantics:**
  - Success (`#16A34A`): Confirmed bookings, verified technician certifications, completed payouts.
  - Warning (`#F59E0B`): Delayed technician alerts, pending estimates, profile requirements.
  - Danger (`#EF4444`): Canceled services, payment failure, emergency stops.

## Typography
Plus Jakarta Sans is deployed across all levels to maintain a cohesive balance between approachable geometric curves and structural clarity. 

- **Weight Discipline:** Headlines utilize Bold (`700`) and Semibold (`600`) to anchor scanning paths. Body copy remains strictly Regular (`400`) or Medium (`500`) to ensure legibility when reading diagnostic breakdowns and quotations.
- **Colombian Localization & Numbers:** Pricing in Colombian Pesos (`$ COP`) must always use tabular figures (`font-variant-numeric: tabular-nums`) and retain standard grouping punctuation (e.g., `$120.000 COP`). Service descriptions must remain legible down to `14px` on standard mobile viewports.

## Layout & Spacing
The layout follows a responsive 12-column fluid grid system anchored by an 8px rhythmic foundation, with 4px sub-increments for compact inputs and tight chips.

- **Breakpoints:**
  - Mobile (`< 640px`): Single-column layout. Horizontal margin is `1rem` (16px), gutters are `1rem`. Navigation defaults to a fixed bottom bar.
  - Tablet (`640px - 1024px`): 6 to 12 columns. Margins expand to `2rem` (32px), gutters scale to `1.5rem` (24px). Split master-detail screens for scheduling.
  - Desktop (`> 1024px`): 12 columns with a max content container width of `1280px`. Margins expand to `3rem` (48px), gutters to `2rem` (32px).
- **Application Padding Rhythm:**
  - Component internals: Inputs and action buttons strictly utilize `space-sm` (8px) vertically and `space-md` (16px) horizontally.
  - Card modules: Internal padding is locked to `space-lg` (24px) for desktop and `space-md` (16px) for mobile.

## Elevation & Depth
Elevation is achieved using a dual strategy of **hairline slate borders** and **ambient low-opacity shadows**. Strong, multi-layered dramatic drop-shadows and glass blurs are avoided to preserve interface velocity and pristine contrast.

- **Level 0 (Flat Surface):** Background `#F8FAFC` without border or shadow.
- **Level 1 (Card & Content Blocks):** White `#FFFFFF` surface accompanied by a 1px solid border in `#E2E8F0` and an ambient shadow: `box-shadow: 0 1px 3px 0 rgba(16, 24, 39, 0.04), 0 1px 2px -1px rgba(16, 24, 39, 0.04)`.
- **Level 2 (Interactive Floating / Hovered Cards):** Used when hovering over technician profiles or service categories: `box-shadow: 0 4px 6px -1px rgba(16, 24, 39, 0.06), 0 2px 4px -2px rgba(16, 24, 39, 0.06)`. Border color remains `#CBD5E1`.
- **Level 3 (Modals, Overlays & Drawers):** For booking dialogs and emergency bottom sheets: `box-shadow: 0 20px 25px -5px rgba(16, 24, 39, 0.1), 0 8px 10px -6px rgba(16, 24, 39, 0.06)`.

## Shapes
The shape language uses moderate, approachable radii matching modern mobile-first applications. 

- **Base Radius (Rounded / `rounded-xl` / 12px - 16px):**
  - Inputs, primary buttons, and alerts use `12px` (`0.75rem`).
  - Cards, modal containers, and bottom sheets use `16px` (`1rem`).
- **Interactive Micro-Elements:** Status tags, category badges, and quick-filter pills implement full circular rounding (`rounded-full`).
- **Dividers:** Fine hairline edges with a standard stroke weight of 1px using `#E2E8F0`.

## Components

### Buttons
Built directly along shadcn/ui conventions:
- **Primary:** Background `#0D9488`, text `#FFFFFF`, radius `12px`, padding `12px 24px`. Hover state shifts to `#0F766E`. Active state scales subtly (`scale-98`). Focus state presents a clean 2px offset ring in `#2DD4BF`.
- **Secondary / Outline:** Background `#FFFFFF`, border 1px solid `#E2E8F0`, text `#101827`. Hover state changes background to `#F1F5F9`.
- **Destructive:** Background `#EF4444`, text `#FFFFFF`. Hover state `#DC2626`.

### Inputs & Select Fields
- Height locked to 48px to satisfy tactile mobile touch targets.
- Base background `#FFFFFF`, border 1px solid `#CBD5E1`, border-radius `12px`.
- Placeholder text in `#94A3B8`. Focus state shifts border to `#0D9488` with a 1px ring in `#0D9488`.
- Form feedback appears directly below the input with a 12px label and Lucide micro-icon.

### Cards & Service Tiles
- Built with `#FFFFFF`, bordered by 1px `#E2E8F0`, with `16px` radius.
- Technician profile cards feature a structured grid: 48px circular technician photo, verified badge icon in `#0D9488`, rating chip, and localized pricing in prominent semibold text (e.g., "Desde $65.000 COP").

### Chips & Filter Badges
- Filter pills (e.g., "Plomería", "Electricistas certificados", "Urgencias 24/7"):
  - Unselected: Background `#F1F5F9`, text `#475569`, border transparent.
  - Selected: Background `#CCFBF1`, text `#0F766E`, border 1px solid `#2DD4BF`.

### Checkboxes & Radios
- Size: 20x20px with a 6px radius (checkbox) or circular (radio).
- Default border 1.5px solid `#94A3B8`. Checked state fills `#0D9488` displaying a white checkmark or center pip.

### Technician Live Status Card (Domain-Specific)
- Sticky bottom or modal container displaying technician assignment details: vehicle plate/type, verified identification badge, dynamic ETA badge with pulse indicator, and direct communication triggers (Call / Chat).
## FixGo Premium · Fase 1

El prototipo público usa un diseño editorial de escritorio y una composición compacta de móvil. Inicio combina el buscador con un retrato de oficio, tres accesos ilustrados y tarjetas de servicios del catálogo. El catálogo usa filtros horizontales y agrupa la ubicación con los resultados de técnicos. El perfil separa identidad, especialidades, solicitud y reseñas en bloques de lectura rápida.

| Token | Valor y uso |
| --- | --- |
| Lienzo, superficie | `#F8F7FC`, `#FFFFFF` |
| Texto, secundario | `#19182C`, `#535267` |
| Marca, foco | `#5145CC`, `#4A39C8` |
| Acción | Degradado `#5C47DC` a `#245FC8`, texto blanco |
| Electricidad, plomería, mantenimiento | `#E0EFD1`, `#D7EBFF`, `#FFE5CC` |
| Acentos | Lavanda `#E9E3FF`, rosa `#F6D8ED` |
| Tipografía | Plus Jakarta Sans si está instalada. Segoe UI y pila del sistema como alternativas locales, sin descarga de fuentes. Títulos fluidos con `clamp()`. |
| Ritmo y medidas | Contenedor de hasta 1296 px, margen fluido de 16–52 px y separación entre secciones de 40–80 px. |
| Forma y elevación | Tarjetas de 24,8 px, controles de tipo píldora y una sombra ambiental. |
| Movimiento | 180 ms para el feedback, con desplazamientos y transiciones desactivados cuando se solicita movimiento reducido. |
| Composición | Cambios en 420, 600, 768 y 1024 px. A partir de 1024 px, tres columnas para los servicios. |

Los tokens viven en `frontend/src/styles/premium.css`; las piezas compartidas del marketplace están en `frontend/src/components/domain/PremiumMarketplace.tsx`. La navegación móvil usa botones con etiquetas, menú desplegable con Escape y accesos inferiores para clientes autenticados en las vistas públicas. Las ilustraciones no transmiten estados y se ocultan de tecnologías de asistencia. La línea de alcance por interfaz, los recursos y las capturas se documentan en `docs/qa/PREMIUM_PHASE1.md`.

## FixGo Premium · v1.1.0

Los tokens definidos en la Fase 1 se aplican también al acceso, el registro y los tres paneles. `globals.css` asigna la paleta a las primitivas de Tailwind y `premium.css` contiene los patrones de composición. La tipografía de titulares usa pesos cercanos a 680–740, medidas fluidas y una pila de fuentes locales.

- **Marketplace.** Fotografía editorial en inicio. Ilustraciones diferenciadas para las doce entradas semilla, con caja de herramientas como respaldo. Los retratos genéricos usan silueta e iniciales. La portada pública reduce su altura y mantiene visible la zona de solicitud.
- **Cuenta.** Composición con fotografía en escritorio y formulario de una columna en móvil. La selección de rol usa tarjetas con nombre y estado explícitos.
- **Cliente y técnico.** Cabeceras breves, accesos visuales, resumen en tarjetas y línea de tiempo con marcas de estado. La confirmación de solicitud solo aparece después de que la API responde con una solicitud creada.
- **Administración.** Sidebar fija dentro de la ventana en escritorio, tabla de usuarios con encabezados diferenciados y tarjetas en móvil. Las métricas se obtienen del backend y usan colores para separar bloques.
- **Navegación móvil.** Dock de tres a cinco destinos debajo de 1024 px, con un solo destino activo, margen reservado para acciones y áreas seguras. El aviso de acceso restringido aparece después de volver al panel autorizado.
- **Accesibilidad.** Foco visible, retorno al disparador al cerrar diálogos, nombres de campos conservados y estados de error anunciados. El movimiento ornamental se desactiva con `prefers-reduced-motion`.

El diseño Premium se incluye en la versión local v1.1.0. La [matriz y la evidencia de Chromium](docs/qa/PREMIUM_FINAL_ACCEPTANCE.md) relacionan las 26 referencias de diseño con sus rutas y variantes.
