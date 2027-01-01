# Spec: Modo oscuro seleccionable

## Estado

Implementada en `feat/013-dark-mode`, pendiente de merge. Versión objetivo: siguiente minor posterior a `3.1.2`.

## Goal

Permitir que la aplicación se use en modo claro u oscuro, con una preferencia seleccionable (`Sistema`, `Claro`, `Oscuro`) persistida en el dispositivo, sin destellos al cargar y manteniendo contraste, legibilidad del mapa y coherencia con el sistema de diseño.

## Contexto y decisiones

- La UI ya usa tokens semánticos de Tailwind v4 (`bg-surface`, `text-ink`, `border-line`, etc.) definidos en `@theme inline`; el tema oscuro se resuelve cambiando variables CSS en tiempo de ejecución según `data-theme` en `<html>`, sin duplicar clases `dark:` por componente.
- `Sistema` es la preferencia por defecto y sigue `prefers-color-scheme` en vivo. `Claro` y `Oscuro` la anulan hasta que el usuario vuelva a cambiar.
- La preferencia se guarda en `localStorage` dentro de `gasStationsPreferences` (misma versión 1, campo opcional `theme`) para conservar comunidad y combustible ya guardados.
- Un script inline en `<head>` aplica `data-theme` antes del primer pintado para evitar flash claro/oscuro en la carga.
- El mapa usa teselas de OpenStreetMap; en oscuro se invierten y desaturan solo las teselas (`.leaflet-tile-pane`), manteniendo marcadores, popups y controles con los tokens de la app.
- Los colores semánticos de error/peligro (`bg-red-50`, `border-red-200`, etc.) se sustituyen por tokens propios para que alertas, badges de cerrada y favoritos se adapten al tema.
- Los botones primarios usan `bg-accent` con `text-on-accent` para mantener contraste AA tanto en claro como en oscuro.

## Requirements

### REQ-001: Paleta oscura y tokens semánticos

- La aplicación SHALL definir una paleta oscura completa para superficies, texto, líneas, acento, señales y peligro, activada por `:root[data-theme='dark']`.
- Los tokens de color de Tailwind SHALL resolver a variables de runtime para que todas las utilidades existentes cambien de tema sin clases duplicadas.
- Los pares principales texto/fondo, acento/fondo y texto sobre acento SHALL mantener contraste WCAG AA.
- `color-scheme` SHALL ser `light` en claro y `dark` en oscuro para adaptar controles nativos y scrollbars.

### REQ-002: Preferencia seleccionable y persistente

- El usuario SHALL poder elegir entre `Sistema`, `Claro` y `Oscuro` desde el Header.
- La preferencia SHALL persistirse en `localStorage` (`gasStationsPreferences`, campo `theme`) sin perder `regionCode` ni `fuel`.
- Sin preferencia guardada, la app SHALL usar `Sistema`.
- En modo `Sistema`, los cambios de `prefers-color-scheme` SHALL aplicarse en vivo.
- Un valor inválido o almacenamiento no disponible SHALL degradar a `Sistema` sin romper la app.

### REQ-003: Carga sin destello y accesibilidad

- Un script inline SHALL fijar `data-theme` antes del primer pintado según la preferencia guardada o `prefers-color-scheme`.
- El selector SHALL ser un control nativo accesible con etiqueta en español y estado visible; en móvil podrá ser compacto manteniendo el nombre accesible.
- El tema SHALL aplicarse sin recargar la página ni cambiar el estado de filtros, mapa o estación seleccionada.

### REQ-004: Mapa, popups y componentes adaptados

- Las teselas del mapa SHALL oscurecerse en modo oscuro sin afectar marcadores, clusters, controles, leyenda ni popups.
- Atribución, controles de zoom, popups, botón de cierre, clusters y botones primarios SHALL usar tokens de tema y mantener contraste.
- Alertas de error, badges de `Cerrada` y estados de favorito SHALL usar tokens de peligro adaptados a ambos temas.
- El chevron de los selects SHALL ser visible en ambos temas.

### REQ-005: Verificación

- Se SHALL añadir cobertura para la utilidad de tema, la persistencia de `theme` y el selector del Header.
- Se SHALL verificar en navegador los modos claro, oscuro y sistema en escritorio y móvil.
- Se SHALL actualizar `DESIGN.md` y `constitution/ROADMAP.md`.
- Pasan `npm test -- --run`, `npm run lint` y `npm run build`.

## Acceptance Criteria

1. El Header permite seleccionar `Sistema`, `Claro` u `Oscuro`, y la elección persiste tras recargar.
2. Toda la UI (Header, filtros, listado, popups, leyenda, estados de carga/error, prefooter y footer) cambia a la paleta oscura y mantiene legibilidad.
3. En `Sistema`, cambiar la preferencia del sistema operativo actualiza la app sin recargar.
4. No hay destello de tema incorrecto al recargar con una preferencia guardada.
5. El mapa se ve oscuro en modo oscuro y los marcadores/popups siguen siendo legibles.
6. Pasan tests, lint y build.
