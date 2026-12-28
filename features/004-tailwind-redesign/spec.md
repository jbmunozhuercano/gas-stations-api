# Spec: Migración a Tailwind CSS v4 y rediseño Ruta Editorial

## Estado

Implementado en la rama `feat/004-tailwind-redesign` sobre `main` (`01c0928`, v2.6.1). Pendiente de PR y merge. Versión objetivo: `3.0.0`.

## Goal

Sustituir todo el sistema de estilos basado en CSS Modules y el tema «Urban Explorer» por Tailwind CSS v4 (configuración CSS-first) y una nueva identidad visual «Ruta Editorial», manteniendo intacta toda la funcionalidad de datos, filtros, geolocalización, favoritos, horarios, mapa Leaflet y accesibilidad existente.

## Contexto y estado de partida

- `main` en v2.6.1 tenía 13 archivos `*.module.css` (12 componentes de `app/components/` más `app/page.module.css`) y el tema «Urban Explorer» descrito en `DESIGN.md`.
- La tipografía era `Smooch_Sans` cargada en `app/layout.tsx`; el fondo usaba imágenes `bg_small.webp`/`bg_large.webp`; el diseño se apoyaba en superficies semitransparentes y bordes redondeados.
- `package.json` no incluía Tailwind ni PostCSS; no existía `postcss.config.mjs`.
- La funcionalidad y la suite de tests (20 archivos, 126 tests) ya estaban consolidadas en `003-rendering-performance`.

## Non-Goals

- No se modifican la fuente de datos ni el fetch directo a `energia.serviciosmin.gob.es` desde el navegador.
- No se añade backend, proxy, autenticación ni persistencia nueva.
- No se cambian la lógica de filtros, geolocalización, debounce, caché, favoritos, horarios, viewport de marcadores ni el número de tests/expectativas funcionales.
- No se añade clustering ni una librería de iconos/animaciones.
- No se elimina ni altera el fix `delete (L.Icon.Default.prototype as any)._getIconUrl` de `GasStationsMap`.
- No se migran las imágenes de fondo antiguas; dejan de ser necesarias.

## Requirements

### REQ-001: Tailwind CSS v4 CSS-first

- `tailwindcss` y `@tailwindcss/postcss` SHALL instalarse como dependencias de desarrollo.
- `postcss.config.mjs` SHALL registrar únicamente el plugin `@tailwindcss/postcss`.
- No SHALL existir `tailwind.config.js`; la configuración SHALL residir en `app/globals.css` con `@import 'tailwindcss'`.
- Los tokens del tema SHALL definirse en `@theme inline` y las utilidades compartidas en `@utility`; el CSS de Leaflet y los estilos base SHALL quedar acotados en `app/globals.css`.

### REQ-002: Tema Ruta Editorial, fuentes y tokens

- La paleta SHALL definirse con tokens `paper`, `paper-soft`, `paper-deep`, `ink`, `ink-soft`, `ink-muted`, `flame`, `flame-dark`, `citrus`, `sage`, `sage-deep` y `signal-{green,yellow,red,grey}`.
- Las sombras SHALL ser duras y sin desenfoque: `--shadow-brutal-sm` (2px), `--shadow-brutal` (4px) y `--shadow-brutal-lg` (7px), en tinta `#151813`.
- Las fuentes SHALL cargarse con `next/font/google`: `Bricolage_Grotesque` (display), `Instrument_Sans` (body) y `DM_Mono` (mono), expuestas como `--font-bricolage`, `--font-instrument` y `--font-dm-mono`.
- `app/globals.css` SHALL incluir las utilidades `bg-atlas-grid`, `bg-road-bands` y `select-chevron`, las animaciones CSS (`list-in`, `item-in`, `road-pulse`) y el bloque `prefers-reduced-motion`.
- El fondo de `body` SHALL ser papel con una trama radial de puntos; el placeholder del mapa y la sección SEO usarán la retícula de atlas.

### REQ-003: Migración completa de componentes y eliminación de CSS Modules

- Todos los componentes de `app/components/`, `app/page.tsx` y `app/layout.tsx` SHALL estilizarse con utilidades Tailwind (más las utilidades/overrides globales permitidos).
- Los 13 archivos `*.module.css` SHALL eliminarse y no SHALL quedar imports `*.module.css`.
- Los cambios de marcado no SHALL romper selectores accesibles ni tests: se conservan roles, `aria-label`, textos y estructura semántica.
- No SHALL añadirse comentarios innecesarios ni librerías de UI/iconos.

### REQ-004: Rediseño visual Ruta Editorial

- **Header**: bloque tinta a ancho completo con icono de surtidor en cuadrado llama, eyebrow mono, H1 display con acentos llama/citrus, sello de fecha y franja `bg-road-bands`.
- **Placeholder del mapa**: fondo sage con retícula, anillos decorativos, brújula citrus `N`, etiqueta `Ruta ES · 01` y tarjeta central con titular `Tu próxima parada` y subtítulo de instrucción.
- **Barra de filtros**: fija abajo en móvil/tablet (respetando `--keyboard-inset`), flotante arriba-centro en escritorio; controles mono uppercase, selects con chevron, botón de ubicación tinta, botón limpiar con etiqueta visible también en móvil.
- **Lista de estaciones**: tarjetas tipo ticket con borde tinta, sombra dura, corazón a la izquierda, nombre display, horario mono y precio en badge citrus; panel sage en escritorio; botón «Ver más» y pista de scroll conservados.
- **Popup y tarjeta**: popup de 286px con superficie papel, borde tinta, sombra dura de 5px y botón de cierre cuadrado citrus; `StationCard` con definición de datos en rejilla y CTA ink a Google Maps.
- **LocationInfo, loading, vacío, error**: toasts/estados con superficie papel o tinta, bordes ink y sombras duras; sin cambios funcionales.
- **Prefooter/Footer**: sección SEO sobre `paper-deep` con retícula y badge `GUÍA DE CARRETERA`; footer tinta con banda de ruta.
- **Marcadores**: los SVG locales `marker-{green,yellow,red,grey}.svg` SHALL actualizar su paleta (relleno señal, trazo `#151813`, círculo interior `#f4efe3`) manteniendo tamaño y ancla.

### REQ-005: Ajustes de interacción y visibilidad

- El input de municipio SHALL tener `220px` de ancho en escritorio para mostrar completo el placeholder `Introduce el municipio`.
- Los selects de comunidad y combustible SHALL mostrar un chevron propio (`select-chevron`) sin depender del indicador nativo.
- El botón `Limpiar` SHALL mostrar su etiqueta de texto en todos los tamaños (además del icono).
- El popup de Leaflet SHALL aplicar `autoPanPaddingTopLeft` de `[16, 112]` en escritorio (`≥1024px`) para quedar por debajo de la barra de filtros y `[16, 16]` en móvil; SHALL reaccionar a cambios de breakpoint.
- El resto de interacciones (búsqueda con debounce, limpiar, favoritos, selección de estación y scroll al mapa) SHALL conservarse.

### REQ-006: Documentación, versión 3.0.0 y SDD

- `DESIGN.md` SHALL describir el tema «Ruta Editorial» con paleta, tipografía, elevación, componentes, layout, motion y accesibilidad reales.
- `AGENTS.md`, `constitution/TECH_STACK.md`, `constitution/ROADMAP.md`, `constitution/MISSION.md` y `README.md` SHALL actualizarse para reflejar Tailwind v4, la ausencia de CSS Modules y el estado v3.0.0.
- `package.json`, `package-lock.json` y `.release-please-manifest.json` SHALL indicar `3.0.0`.
- Esta feature SHALL documentarse con `spec.md`, `plan.md` y `tasks.md` en `features/004-tailwind-redesign/`.

## Acceptance Criteria

1. `tailwindcss` y `@tailwindcss/postcss` están instalados; `postcss.config.mjs` existe; no hay `tailwind.config.js`; `app/globals.css` importa Tailwind y define tokens/utilidades.
2. `next/font` carga Bricolage Grotesque, Instrument Sans y DM Mono y el layout aplica sus variables.
3. No queda ningún archivo `*.module.css` ni imports de CSS Modules; todos los componentes usan utilidades Tailwind y los estilos globales permitidos.
4. La identidad Ruta Editorial se aplica en header, placeholder, filtros, lista, popup, estados, prefooter y footer; los marcadores SVG usan la nueva paleta.
5. El placeholder del municipio se ve completo en escritorio; los selects muestran chevron; `Limpiar` muestra texto en móvil; el popup no queda tapado por la barra de filtros en escritorio.
6. Se mantiene el fix de iconos Leaflet y no cambia la lógica funcional; la suite de tests pasa sin cambios de comportamiento.
7. `npm test -- --run`, `npm run lint` y `npm run build` pasan (el único warning de lint es el archivo generado preexistente de coverage) y la verificación visual en navegador headless cubre escritorio y móvil.
8. `DESIGN.md`, `AGENTS.md`, constitución, README, feature 004 y versión `3.0.0` están actualizados.

## Verificación

- **Tests:** `npm test -- --run` → 20 archivos, 126 tests pasan.
- **Lint:** `npm run lint` → 0 errores; 1 warning preexistente en `coverage/block-navigation.js`.
- **Build:** `npm run build` → correcto con Next.js 16.2.9.
- **Navegador (headless, Chromium vía `agent-browser`):**
  - Escritorio `1440×1000`: placeholder inicial, selección de Madrid (897 estaciones), búsqueda `Madrid` (283 estaciones), panel de lista a la derecha, popup de estación y toast de media; popup con `top` relativo a mapa ≥112px, por debajo de la barra de filtros; placeholder completo; chevrons visibles.
  - Móvil `390×844`: layout inicial, barra de filtros fija inferior con etiqueta `Limpiar` visible, búsqueda y popup; sin solapamientos con la barra; `scrollIntoView` al pulsar estación conserva el comportamiento.
  - Datos obtenidos de la API real del ministerio (respuesta correcta desde IP española).
- **Limitaciones:** la verificación táctil/teclado virtual real en dispositivo físico sigue siendo una comprobación manual pendiente (heredada de 003).
