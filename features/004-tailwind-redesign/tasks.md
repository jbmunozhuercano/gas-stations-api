# Tasks: Migración a Tailwind CSS v4 y rediseño Ruta Editorial

> Estado: implementado y mergeado en `main` mediante PR #43 (release pendiente). Verificación detallada en `spec.md`.

## Task 0: Línea base y rama
- [x] Partir de `main` (`01c0928`, v2.6.1) y crear la rama `feat/004-tailwind-redesign`.
- [x] Revisar el estado visual y funcional previo (CSS Modules, tema Urban Explorer, Smooch Sans, 13 archivos CSS).

## Task 1: Tailwind CSS v4
**Files:** `package.json`, `package-lock.json`, `postcss.config.mjs`, `app/globals.css`.
- [x] Instalar `tailwindcss@^4.3.5` y `@tailwindcss/postcss@^4.3.5` como devDependencies.
- [x] Crear `postcss.config.mjs` con `@tailwindcss/postcss`; sin `tailwind.config.js`.
- [x] Reescribir `app/globals.css` con `@import 'tailwindcss'`, `@theme inline`, `@utility`, base y keyframes.

## Task 2: Tema, fuentes y layout
**Files:** `app/globals.css`, `app/layout.tsx`.
- [x] Definir paleta Ruta Editorial, familias y sombras duras en `@theme inline`.
- [x] Implementar `bg-atlas-grid`, `bg-road-bands` y `select-chevron`.
- [x] Cargar `Bricolage_Grotesque`, `Instrument_Sans` y `DM_Mono` con `next/font/google` y exponer variables.
- [x] Mantener metadata, JSON-LD, `preconnect` y `viewport` existentes.

## Task 3: Migración de componentes y eliminación de CSS Modules
**Files:** `app/page.tsx`, `app/components/*/index.tsx`, `app/**/*.module.css`.
- [x] Migrar `Header`, `Footer`, `Prefooter`, `Select`, `InputField`, `LocationButton`, `ClearButton`, `GasTypeSelector`, `StationList`, `StationCard`, `LocationInfo`, `GasStationsMap` y `page.tsx` a utilidades Tailwind.
- [x] Eliminar los 13 archivos `*.module.css` y verificar que no quedan imports.
- [x] Aplicar rediseño Ruta Editorial en header, placeholder, filtros, tickets, popup, estados, prefooter y footer.
- [x] Actualizar los SVG de marcadores locales a la nueva paleta.

## Task 4: Ajustes de interacción y mapa
**Files:** `InputField`, `Select`, `GasTypeSelector`, `ClearButton`, `GasStationsMap`.
- [x] Ampliar el input a 220px en escritorio para mostrar el placeholder completo.
- [x] Añadir chevron CSS a selects de comunidad y combustible.
- [x] Mostrar la etiqueta `Limpiar` en móvil/tablet.
- [x] Añadir `autoPanPaddingTopLeft` responsive al popup (`112px` desktop / `16px` móvil) y estado `isDesktop` con listener de media query.
- [x] Verificar que `L.Icon.Default` fix, viewport y controlador de foco permanecen intactos.

## Task 5: Verificación visual en navegador
- [x] Capturar y revisar escritorio `1440×1000`: placeholder, Madrid (897 estaciones), búsqueda `Madrid` (283), lista y toast.
- [x] Capturar y revisar popup en escritorio; comprobar que no queda bajo la barra de filtros.
- [x] Capturar y revisar móvil `390×844`: placeholder, barra de filtros fija, búsqueda, etiqueta Limpiar y popup.
- [x] Comprobar geometría DOM del input (220px), nav y popup en ambos viewports.

## Task 6: Documentación y versión 3.0.0
**Files:** `DESIGN.md`, `AGENTS.md`, `README.md`, `constitution/*.md`, `package.json`, `package-lock.json`, `.release-please-manifest.json`, `features/004-tailwind-redesign/*`.
- [x] Reescribir `DESIGN.md` con el sistema «Ruta Editorial».
- [x] Actualizar `AGENTS.md` y `README.md` para Tailwind v4 y sin CSS Modules.
- [x] Actualizar `constitution/TECH_STACK.md`, `ROADMAP.md` y `MISSION.md`.
- [x] Crear `spec.md`, `plan.md` y `tasks.md` de la feature 004.
- [x] Subir versión a `3.0.0` en `package.json`, `package-lock.json` y `.release-please-manifest.json`.

## Task 7: Verificación final
- [x] Ejecutar `npm test -- --run`, `npm run lint` y `npm run build` tras los últimos cambios.
- [x] Revisar `git diff`/estado y preparar commit/PR (mergeado mediante PR #43).

## Follow-ups
- [ ] Validar en dispositivo físico iOS/Android el teclado virtual y la barra fija con la nueva tipografía.
- [ ] Revisar contraste/legibilidad de estados deshabilitados en condiciones de luz exterior si se reporta.
- [ ] Confirmar que release-please genera la entrada de `CHANGELOG.md` y la etiqueta de release al mergear (release pendiente; PR #44 abierto como `3.1.0`).
