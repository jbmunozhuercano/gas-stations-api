# Plan: Migración a Tailwind CSS v4 y rediseño Ruta Editorial

## Estado

Implementado en `feat/004-tailwind-redesign` sobre `main` (`01c0928`, v2.6.1). Pendiente de PR y merge. Resultados de verificación en `spec.md` → «Verificación».

## Dependencia

Parte del estado mergeado de `003-rendering-performance` (v2.6.1): mapa diferido, filtrado por viewport, lista limitada a 50, teclado móvil y suite de 126 tests.

## Architecture

### 1. Configuración Tailwind v4 CSS-first

- `npm install -D tailwindcss @tailwindcss/postcss` → `tailwindcss@^4.3.5`, `@tailwindcss/postcss@^4.3.5`.
- `postcss.config.mjs`:
  ```js
  const config = { plugins: { '@tailwindcss/postcss': {} } };
  export default config;
  ```
- Sin `tailwind.config.js`; todo el tema vive en `app/globals.css`:
  - `@import 'tailwindcss'`.
  - `@theme inline` con colores, familias (`--font-display`, `--font-sans`, `--font-mono`) y sombras duras.
  - `@utility bg-atlas-grid`, `@utility bg-road-bands`, `@utility select-chevron`.
  - `@layer base`: root 16px/18px responsive, body papel con trama radial, `main` flex, `::selection` citrus, `:focus-visible` contorno llama de 3px.
  - `@keyframes list-in`, `item-in`, `road-pulse`; bloque `@media (prefers-reduced-motion: reduce)`.
  - Overrides de Leaflet (controles, atribución, popup, close button).

### 2. Fuentes y layout

- `app/layout.tsx` carga `Bricolage_Grotesque` (400/600/700/800), `Instrument_Sans` (400/500/600/700) y `DM_Mono` (400/500) con `variable` y `display: 'swap'`.
- El `<html>`/`<body>` reciben las variables de fuente y las utilidades base; se conserva metadata, JSON-LD, `preconnect` y `viewport`.

### 3. Migración de componentes

Se sustituyen CSS Modules por utilidades Tailwind en:

| Componente | Cambios visuales clave |
|---|---|
| `Header` | Bloque ink, icono surtidor, eyebrow mono, H1 display con acentos llama/citrus, sello de fecha, banda `bg-road-bands`. |
| `Select` / `GasTypeSelector` | Controles mono con borde ink, sombra dura, chevron `select-chevron`, hover citrus; anchos desktop 190/188px. |
| `InputField` | Fondo `paper-soft`, placeholder muted, ancho desktop 220px para placeholder completo. |
| `LocationButton` / `ClearButton` | Botones ink/paper con iconos inline; etiqueta `Limpiar` visible en todos los tamaños; estados disabled/loading. |
| `LocationInfo` | Toast ink/paper con acentos citrus; posicionamiento sobre barra móvil y centrado inferior en escritorio. |
| `StationList` | Tickets `paper-soft` con borde ink, sombra dura, corazón, precio citrus, horario mono; panel sage en escritorio; «Ver más» y scroll hint. |
| `StationCard` | Popup tipo ficha editorial con dl en rejilla, bordes discontinuos y CTA ink. |
| `GasStationsMap` | Clases Tailwind en `MapContainer`; popup con `autoPanPaddingTopLeft` responsive; se conserva icon fix, viewport y controlador. |
| `Prefooter` / `Footer` | Sección SEO con `bg-atlas-grid` y badge guía; footer ink con banda de ruta. |
| `page.tsx` | Placeholder rediseñado, nav responsive, estados loading/vacío/error y toasts con utilidades; sin `page.module.css`. |

- Eliminados los 13 `*.module.css`; `app/globals.css` conserva solo lo global/Leaflet.
- Los SVG de `public/leaflet/marker-*.svg` se rellenan con la nueva paleta y mantienen dimensiones.

### 4. Ajustes funcionales de soporte visual

- `GasStationsMap`: constante `DESKTOP_POPUP_PADDING = [16, 112]` y `MOBILE_POPUP_PADDING = [16, 16]`; `useState` inicial con `matchMedia('(min-width: 1024px)')` y listener de cambio; se pasa `popupPadding` a cada `StationMarker` memoizado y a `<Popup autoPanPaddingTopLeft>`.
- Motivo: Leaflet auto-pan colocaba el popup a 5px del borde superior del mapa, quedando tapado por la barra de filtros flotante; el padding de 112px lo mantiene visible.
- No se cambia la lógica de foco, viewport ni clustering.

### 5. Documentación y versión

- Reescritura completa de `DESIGN.md` para «Ruta Editorial».
- Actualización de `AGENTS.md` (convenciones de estilos), `README.md` (styling), `constitution/TECH_STACK.md` (Tailwind, theme, decisiones), `ROADMAP.md` (estado v3.0.0, feature 004 y follow-up de zoom resuelto), `MISSION.md` (versión de referencia).
- `package.json`/`package-lock.json` a `3.0.0` (`npm version 3.0.0 --no-git-tag-version`) y `.release-please-manifest.json` a `3.0.0`.
- Alta de `features/004-tailwind-redesign/{spec,plan,tasks}.md`.

## Files to Modify

| File | Change |
|---|---|
| `package.json`, `package-lock.json`, `postcss.config.mjs` | Tailwind v4 + PostCSS; versión 3.0.0 |
| `app/globals.css` | Tailwind import, tema, utilidades, base, keyframes, Leaflet |
| `app/layout.tsx` | Fuentes Google Bricolage/Instrument/DM Mono |
| `app/page.tsx` | Migración a Tailwind, placeholder y estados rediseñados |
| `app/components/*/index.tsx` | Migración de los 12 componentes |
| `app/**/*.module.css` (13) | Eliminados |
| `public/leaflet/marker-*.svg` | Nueva paleta de marcadores |
| `DESIGN.md`, `AGENTS.md`, `README.md`, `constitution/*.md`, `.release-please-manifest.json` | Documentación y versión |
| `features/004-tailwind-redesign/*.md` | Especificación, plan y tareas |

## Testing Strategy

- **Funcional:** suite existente con Vitest/RTL (`npm test -- --run`) sin cambios de comportamiento; 20 archivos / 126 tests.
- **Estática:** `npm run lint` (0 errores) y `npm run build` (Next.js 16.2.9, verificación de compilación de fuentes y CSS).
- **Visual/manual asistida:** `agent-browser` contra el servidor de desarrollo con API real:
  - Escritorio 1440×1000: placeholder, Madrid, búsqueda, lista, popup y toast.
  - Móvil 390×844: placeholder, filtros, búsqueda y popup.
  - Comprobación de geometría DOM (`getBoundingClientRect`) para popup vs barra de filtros y placeholder del input.
- **Regresión de mapas:** conservar fix de `L.Icon.Default`, assets locales, atribución OSM y títulos/alt de marcadores.
