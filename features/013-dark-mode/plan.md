# Plan: Modo oscuro seleccionable

## Enfoque

1. Convertir los tokens de `@theme inline` en referencias a variables CSS de runtime (`--app-*`) y definir paleta clara en `:root` y oscura en `:root[data-theme='dark']`, incluyendo sombras, peligro, `on-accent` y `color-scheme`.
2. Añadir en `globals.css` los ajustes oscuros del mapa (filtro de teselas, atribución), chevron de selects y sombras de popups/marcadores usando variables.
3. Crear `app/utils/theme.ts` con tipos, validación, resolución `system -> light/dark`, aplicación al DOM y script inline anti-flash.
4. Extender `app/utils/preferences.ts` con `theme` opcional validado, manteniendo compatibilidad con la versión 1 y el resto de preferencias.
5. Crear `app/components/ThemeSelector/index.tsx` (client) con un `<select>` nativo superpuesto a un control compacto con icono y etiqueta visible en escritorio; integrarlo en `Header`.
6. Aplicar el script inline en `app/layout.tsx` y `suppressHydrationWarning` en `<html>`.
7. Sustituir colores rojos literales por tokens `danger-*` y `text-white` sobre acento por `text-on-accent` en los componentes afectados.
8. Añadir tests de `theme`, `preferences` y `ThemeSelector`; actualizar `DESIGN.md` y `ROADMAP.md`; verificar en navegador y ejecutar tests, lint y build.

## Archivos

- `app/globals.css`
- `app/layout.tsx`
- `app/utils/theme.ts`
- `app/utils/preferences.ts`
- `app/components/ThemeSelector/index.tsx`
- `app/components/Header/index.tsx`
- `app/components/StationCard/index.tsx`
- `app/components/StationList/index.tsx`
- `app/components/FilterToggleButton/index.tsx`
- `app/components/LocationButton/index.tsx`
- `app/components/MapErrorBoundary/index.tsx`
- `app/components/Select/index.tsx`
- `app/page.tsx`
- `app/utils/__tests__/preferences.test.ts`
- `app/utils/__tests__/theme.test.ts`
- `app/components/ThemeSelector/__tests__/ThemeSelector.test.tsx`
- `DESIGN.md`
- `constitution/ROADMAP.md`
- `features/013-dark-mode/*`

## Riesgos

- Tailwind `@theme inline` con valores estáticos inlina colores en las utilidades; por eso los tokens deben apuntar a `var(--app-*)` para permitir el cambio en runtime. Se comprobará el CSS generado.
- El script inline debe ejecutarse antes del pintado y tolerar `localStorage` bloqueado o JSON corrupto.
- El filtro de teselas no debe afectar a marcadores ni popups; se limita a `.leaflet-tile-pane` y se verifica visualmente.
- El selector no debe provocar desajustes de hidratación: el estado inicial es `system` y se sincroniza tras montar, mientras el script inline ya fijó el tema correcto.
