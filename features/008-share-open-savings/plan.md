# Plan: Compartir estación, filtro de abiertas y ahorro estimado

## Estado

Implementado en la rama `feat/004-tailwind-redesign`. Detalle de requisitos en `spec.md`. Depende de `005`, `006` y `007`.

## Dependencia

Parte del estado actual de `page.tsx` (consultas, `openById`, `filteredStations`, anuncio `aria-live`), de `shareState.ts` (`parseShareState`, `buildShareStateUrl`), de `StationList`/`StationCard`/`GasStationsMap` y de los helpers de `priceFormat.ts`. No requiere cambios en la API ni en la caché.

## Architecture

### 1. Ampliar el estado compartible en URL

- Extender `ShareState` en `app/utils/shareState.ts`:
  ```ts
  export type StationSort = 'precio' | 'distancia' | 'apertura';

  export interface ShareState {
    regionCode?: string;
    query?: string;
    fuelSlug?: FuelSlug;
    stationId?: string;
    openOnly?: boolean;
    sort?: StationSort;
  }
  ```
- Añadir `'open'` y `'sort'` a `SHARE_KEYS`.
- `parseShareState`:
  - `open=1` → `openOnly: true`; cualquier otro valor se ignora.
  - `sort` solo acepta `precio | distancia | apertura`; valores desconocidos se ignoran (el defecto es `precio`).
- `buildShareStateQuery`:
  - Escribir `open=1` solo si `openOnly` es verdadero.
  - Escribir `sort` solo si es un valor válido distinto de `precio`.
- `buildShareStateUrl` mantiene la preservación actual de parámetros ajenos y hash.
- Tests en `shareState.test.ts`: parseo/construcción de `open` y `sort`, valores inválidos, `sort=precio` omitido, preservación de extras y `station`.

### 2. Compartir URL de estación

- Crear `app/utils/shareUrl.ts` con una función pura/inyectable:
  ```ts
  export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'error';

  export async function shareOrCopyUrl(
    data: { title: string; text: string; url: string },
    deps?: {
      share?: (data: ShareData) => Promise<void>;
      writeClipboard?: (text: string) => Promise<void>;
    },
  ): Promise<ShareResult>;
  ```
- Comportamiento:
  1. Si existe `share` (por defecto `navigator.share`), invocarlo; si resuelve → `shared`; si rechaza con `AbortError`/cancelación → `cancelled`; ante otro error continuar al portapapeles.
  2. Si no hay `share` o falla, usar `writeClipboard` (por defecto `navigator.clipboard.writeText`) → `copied`; si falla → `error`.
  3. Guardas para SSR/ausencia de `navigator`.
- En `page.tsx`, derivar `shareStation` con `useCallback`:
  - Construir el estado actual `{ regionCode, query: searchTerm, fuelSlug, stationId: station.IDEESS, openOnly, sort }`.
  - Obtener la ruta relativa con `buildShareStateUrl(window.location.href, state)` y convertirla en URL absoluta con `window.location.origin`.
  - Llamar a `shareOrCopyUrl` con título/texto en español que incluyan `station.Rótulo`.
  - No modificar la URL actual salvo el efecto normal de sincronización; no usar `pushState`.
- Propagar el callback `onShareStation?: (station: Station) => Promise<ShareResult>` (o `onShare`) desde `page.tsx` → `GasStationsMap` → `StationMarker` → `StationCard`.
- En `StationCard`, añadir un botón `Compartir` junto al de favorito (misma zona de acciones, sin romper el layout del encabezado):
  - Estado local `shareStatus`/`shareMessage` con timeout de limpieza; renderizar un `<span role="status" aria-live="polite">` con `Enlace copiado`, `Enlace compartido` o error.
  - `AbortError` no muestra mensaje; el botón no provoca cierre del popup ni propaga el clic.
  - `StationCard` sigue memoizado y los tests sin `onShare` no cambian.
- Tests:
  - `shareState.test.ts` para la URL absoluta/relativa con `station`, `open`, `sort`, parámetros ajenos y ausencia de coordenadas.
  - `shareUrl.test.ts` con mocks de `share`/portapapeles: éxito, cancelación, fallback, error y SSR.
  - `StationCard.test.tsx`: botón visible, estados accesibles, cancelación silenciosa y no propagación de clic.
  - `page.test.tsx`: integración del callback y URL construida (sin llamar a APIs reales).

### 3. Filtro de abiertas y orden efectivo

- Definir en `app/utils/stationSort.ts` (nuevo) los helpers puros:
  ```ts
  export function filterOpenStations(
    views: StationView[],
    openById: ReadonlyMap<string, boolean | null>,
  ): StationView[];

  export function sortStationViews(
    views: StationView[],
    options: {
      sort: StationSort;
      favoriteIds: ReadonlySet<string>;
      openById: ReadonlyMap<string, boolean | null>;
      hasLocation: boolean;
    },
  ): StationView[];
  ```
- Reglas de `filterOpenStations`: mantener solo `openById.get(id) === true`.
- Reglas de `sortStationViews`:
  - Favoritos primero siempre (`favoriteIds.has(IDEESS)`).
  - `precio`: precio finito ascendente; `NaN` al final; empate por `IDEESS`.
  - `distancia`: solo con `hasLocation`; leer `distance` de la estación (añadido por `filterStationsByDistance`), no finito al final; empate por precio y `IDEESS`. Si `hasLocation` es falso, comportarse como `precio`.
  - `apertura`: `true` antes que `null` antes que `false`; dentro de cada grupo precio ascendente; empate por `IDEESS`.
- `StationList` deja de ordenar con su lógica interna y usa `sortStationViews` con props `sort`, `openById`, `focusedStationId` (si existe) y `hasLocation`; mantener el límite de 50 y «Ver más» sobre el resultado ya ordenado/filtrado.
- En `page.tsx`:
  - Añadir estados `openOnly` (por defecto `false`) y `sort` (`StationSort`, por defecto `precio`).
  - Hidratar ambos desde `parseShareState` antes de marcar `hydrated`; si `sort === 'distancia'` sin coordenadas activas, normalizar a `precio`.
  - Derivar `openById` a partir de `stationViews`; derivar `displayViews = openOnly ? filterOpenStations(stationViews, openById) : stationViews`. Usar `displayViews` para lista, mapa, conteo, media y centro; `openById` sigue calculándose sobre todas las vistas de la comunidad para no perder estados al activar/desactivar el filtro.
  - Pasar `openOnly`, `sort`, `onToggleOpenOnly`, `onSortChange`, `openById` y `hasLocation` a los consumidores.
  - Incluir `openOnly` y `sort` en el efecto de sincronización de URL y en `filterAnnouncement`; el texto debe indicar `abiertas ahora` cuando el filtro esté activo y el orden efectivo.
  - `clearSelections` restablece `openOnly=false` y `sort='precio'`; `handleRegionChange` conserva ambos valores salvo que no haya comunidad (limpiar estados dependientes).
- UI en `page.tsx` (barra de filtros existente):
  - Checkbox/switch nativo con `aria-label` o `<label>` `Abiertas ahora`; estilo compacto con tokens actuales, sin depender solo del color.
  - `select` nativo con `aria-label="Ordenar por"` y opciones `Precio`, `Distancia` (disabled si `!hasCoordinates` o `!useLocation`) y `Abiertas primero`.
  - En móvil, integrar en el flujo de la barra fija sin overflow horizontal; reutilizar clases de `Select`/controles existentes y `select-chevron`.
- Estado vacío: si `displayViews.length === 0` y `openOnly` es la causa (hay estaciones antes del filtro), mostrar mensaje específico y acción `Quitar filtro` que solo desactive `openOnly`; conservar búsqueda y comunidad.
- Tests:
  - `stationSort.test.ts`: favoritos primero en todos los órdenes, precio/distancia/apertura, desconocidos al final, desempates deterministas y fallback de distancia sin ubicación.
  - `StationList.test.tsx`: filtro/orden aplicados antes de «Ver más», props estables y renderizado de controles.
  - `page.test.tsx`: activar filtro actualiza lista/mapa/media/anuncio; URL con `open=1&sort=apertura`; `sort=distancia` sin ubicación cae en `precio`; estado vacío y acción de limpieza.

### 4. Ahorro por depósito en `StationCard`

- En `app/utils/priceFormat.ts`, añadir:
  ```ts
  export interface TankDifference {
    text: string;
    tone: PriceDeltaTone;
  }

  export function formatTankDifference(
    delta: number,
    liters?: number,
  ): TankDifference | null;
  ```
- Cálculo: `abs(delta) * 50` por defecto; devolver `null` si `delta` o el resultado no son finitos o si `delta` redondeado a céntimos es 0. Texto resultante: `≈ {importe} € menos en 50 L` (`tone: 'below'`) o `≈ {importe} € más en 50 L` (`tone: 'above'`), con coma decimal y dos decimales.
- En `StationCard`, reutilizar `highlightedDelta`/`highlightedPriceValue` y `averagePrice` para calcular la diferencia con `delta = highlightedPriceValue - averagePrice`; renderizar la línea bajo el bloque protagonista con `text-signal-green` o `text-signal-red` y texto explícito. No renderizar si el delta no aplica.
- Tests en `priceFormat.test.ts` y `StationCard.test.tsx`: valores positivos/negativos, cero, `NaN`, redondeo, texto accesible y ausencia cuando no hay media.

### 5. Documentación y verificación

- Actualizar `DESIGN.md` (controles de orden/filtro, botón compartir, ahorro en popup), `constitution/ROADMAP.md` al implementar y `docs/TESTING.md` con los nuevos tests.
- Verificar en navegador con `agent-browser` escritorio `1440×1000` y móvil `390×844`: compartir/copiar, apertura de URL compartida, filtro de abiertas, orden, estado vacío, anuncio accesible y ausencia de overflow.

## Files to Modify

| File | Change |
|---|---|
| `app/utils/shareState.ts`, `app/utils/__tests__/shareState.test.ts` | `open`, `sort`, validación y URL |
| `app/utils/shareUrl.ts` (nuevo), `app/utils/__tests__/shareUrl.test.ts` (nuevo) | Compartir/copiar con fallbacks |
| `app/utils/stationSort.ts` (nuevo), `app/utils/__tests__/stationSort.test.ts` (nuevo) | Filtro de abiertas y orden determinista |
| `app/utils/priceFormat.ts`, `app/utils/__tests__/priceFormat.test.ts` | `formatTankDifference` |
| `app/components/StationCard/index.tsx`, `__tests__/StationCard.test.tsx` | Botón compartir, estado accesible y ahorro |
| `app/components/GasStationsMap/index.tsx` | Propagar callback de compartir y orden/estado a popup |
| `app/components/StationList/index.tsx`, `__tests__/StationList.test.tsx` | Orden externo, props de filtro y estado vacío |
| `app/page.tsx`, `app/__tests__/page.test.tsx` | Estados `openOnly`/`sort`, URL, anuncios, filtro y callback |
| `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md` | Documentación y roadmap al implementar |

## Testing Strategy

- **Unitarios:** `shareState`, `shareUrl`, `stationSort` y `formatTankDifference` con casos límite y dependencias inyectadas.
- **Componentes:** `StationCard` (compartir, ahorro, accesibilidad), `StationList` (orden/filtro, «Ver más») y propagación de props por `GasStationsMap`.
- **Página:** hidratación URL, sincronización `replaceState`, filtro de abiertas, orden, estado vacío, anuncio `aria-live` y compartir.
- **Estática:** `npm test -- --run`, `npm run lint`, `npm run build`.
- **Navegador:** escritorio y móvil, teclado, cancelación de compartir, URL compartida y comprobación de overflow horizontal.
