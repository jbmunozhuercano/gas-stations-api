# Plan: Búsqueda clara, estado compartible y preferencias

## Estado

Propuesto. No implementado. Detalle de requisitos en `spec.md`. Depende de que `004-tailwind-redesign` esté integrada.

## Dependencia

Parte del estado de `004`: Tailwind v4, búsqueda priorizada municipio > C.P. > rótulo, barra de filtros responsive, `clearSearch` existente en `page.tsx`, `loadCommunities` cacheado y `localStorage` para favoritos.

## Architecture

### 1. Catálogo centralizado de combustibles

- Crear `app/constants/fuels.ts` con la lista ordenada de combustibles soportados:
  ```ts
  {
    key: 'Precio Gasolina 95 E5',
    label: 'Gasolina 95 E5',
    slug: 'gasolina95',
  }
  ```
- Exportar el combustible por defecto, `getFuelBySlug` y `getFuelByKey`; validar siempre contra la lista conocida.
- Reutilizar el catálogo en `app/page.tsx`, `app/components/GasTypeSelector` y la serialización de URL para evitar slugs duplicados.

### 2. Estado puro de URL

- Crear `app/utils/shareState.ts`:
  - `parseShareState(search: string): { regionCode?: string; query?: string; fuelSlug?: string }`.
  - `buildShareStateQuery({ regionCode, query, fuelSlug }): string`.
- El parser no conoce el catálogo de comunidades: solo limita formatos (`ccaa` numérico, `q` a 80 caracteres, slugs conocidos). La validación del código de comunidad se hace con `loadCommunities`.
- El builder preserva parámetros ajenos y hash desde `window.location` en `page.tsx`; la función pura solo construye los parámetros propios.
- No se serializan `lat`/`lon`, `useLocation` ni radio.

### 3. Preferencias seguras

- Crear `app/utils/preferences.ts` con clave `gasStationsPreferences` y forma `{ version: 1, regionCode: string, fuel: FuelSlug }`.
- `readPreferences` valida JSON, versión, tipos y slugs; devuelve `null` ante cualquier fallo o ausencia de `window`.
- `writePreferences(patch)` fusiona con lo existente, ignora escrituras fallidas (`try/catch`) y `clearRememberedRegion()` elimina solo `regionCode` conservando `fuel`.
- Los tests cubren lectura válida, JSON inválido, versión incorrecta, valores fuera de catálogo, `setItem` lanzando cuota y `localStorage` ausente.

### 4. Limpieza de búsqueda en el input

- Extender `InputField` con `onClear?: () => void`:
  - Envolver input y botón en un contenedor `relative min-w-0 flex-1 lg:w-[240px] lg:flex-none`.
  - El input mantiene `flex-1`/`w-full`; el botón «X» se posiciona a la derecha con `aria-label="Limpiar búsqueda"`, `title` opcional y tamaño táctil mínimo de 32-40 px.
  - El botón solo se renderiza si `searchTerm.length > 0 && !disabled`; al pulsarlo llama a `onClear`.
- En `page.tsx`, pasar `onClear={clearSearch}` y actualizar placeholder/`aria-label` según REQ-002.
- `ClearButton` y `clearSelections` no cambian.

### 5. Hidratación y sincronización de estado en `page.tsx`

- Ref `hydratedRef` para evitar escribir la URL antes de terminar la hidratación.
- Efecto de arranque (una vez):
  1. Leer `parseShareState(window.location.search)` y preferencias con `readPreferences`.
  2. Si hay `q` válido, aplicar `inputValue` y `searchTerm` (sin esperar a comunidades).
  3. Aplicar `fuel` de URL válido; si no, preferencia válida; si no, defecto.
  4. Si hay `ccaa` en URL, resolverlo con `loadCommunities`; si existe en el catálogo, aplicar `regionCode`; si falla o no existe, ignorar y no lanzar fetch. Si no hay `ccaa` en URL, aplicar preferencia `regionCode` sin validar contra catálogo (la API responderá o el usuario corregirá; alternativa: validarla solo si el catálogo ya está disponible).
  5. Marcar `hydratedRef.current = true`.
- Efecto posterior a la hidratación: construir query con `fuel` (solo si difiere del defecto), `ccaa` y `q` recortado no vacío; actualizar con `history.replaceState(null, '', nextUrl)` preservando `window.location.pathname`, parámetros ajenos y hash.
- `handleRegionChange`: guardar `regionCode` si no está vacío; si se limpia, `clearRememberedRegion`; conservar la lógica existente de caché/loading/limpieza de búsqueda.
- `handleFuelChange`: guardar `fuel` mediante `writePreferences`.
- `clearSelections`: añadir `clearRememberedRegion()`; el combustible permanece.
- Cuidado con dependencias de efectos y con el debounce: la URL de `q` debe reflejar el término aplicado (`searchTerm`) y no cada tecla sin debounce, o se actualizará con el mismo debounce que la búsqueda.

### 6. Accesos rápidos a comunidades

- Crear `app/components/QuickCommunities/index.tsx` (convención de carpeta + `index.tsx`):
  - Recibe `onSelect(regionCode: string)` y renderiza una sección con título accesible («Comunidades frecuentes») y botones tipo chip.
  - Carga `loadCommunities()` una vez; resuelve una lista preferida de alias normalizados y omite las que no encuentre.
  - Si está cargando o falla, no muestra nada; no bloquea el placeholder inicial.
  - Se usa dentro del bloque de placeholder cuando `!regionCode` en `page.tsx`; al seleccionar, llama a `handleRegionChange(code)`.
- Reutiliza `normalizeSearchText` de `app/utils/search.ts` para comparar nombres con/sin tildes y mayúsculas.

## Files to Modify

| File | Change |
|---|---|
| `app/constants/fuels.ts` (nuevo) | Catálogo de combustibles, slugs y helpers |
| `app/utils/shareState.ts` (nuevo) | Parseo/construcción pura de query params |
| `app/utils/__tests__/shareState.test.ts` (nuevo) | Casos válidos/inválidos y slug mapping |
| `app/utils/preferences.ts` (nuevo) | Persistencia segura de región/combustible |
| `app/utils/__tests__/preferences.test.ts` (nuevo) | Validación y fallos de storage |
| `app/components/InputField/index.tsx` | Botón de limpieza, placeholder, aria-label |
| `app/components/InputField/__tests__/InputField.test.tsx` | Tests de limpieza y textos |
| `app/components/QuickCommunities/index.tsx` (nuevo) | Chips de comunidades frecuentes |
| `app/components/QuickCommunities/__tests__/QuickCommunities.test.tsx` (nuevo) | Resolución de alias y selección |
| `app/components/GasTypeSelector/index.tsx` | Usar catálogo central si procede |
| `app/page.tsx` | Hidratación URL/preferencias, sync URL, persistencia, clearSearch, chips |
| `app/__tests__/page.test.tsx` | Integración URL, preferencias, limpieza y labels nuevos |
| `DESIGN.md`, `constitution/ROADMAP.md` | Documentar controles/estado al implementar |

## Testing Strategy

- **Unitarios:** `shareState` (parámetros extra, hash, truncado de `q`, slugs desconocidos, ausencias), `preferences` (JSON corrupto, versión, cuota, SSR), `fuels`.
- **Componentes:** `InputField` (X visible solo con texto, click llama `onClear`, label/placeholder), `QuickCommunities` (solo alias resueltos, click selecciona, fallo de catálogo no revienta), `Select` sin regresiones.
- **Página (RTL):** hidratar URL con `ccaa/q/fuel`; ignorar `ccaa` inválido sin fetch; actualizar query con `replaceState`; restaurar y borrar preferencias; limpiar búsqueda conservando comunidad; chips cargan comunidad.
- **Estática y navegador:** `npm test -- --run`, `npm run lint`, `npm run build`; comprobación manual/asistida de URL compartida, recarga, limpieza sin perder comunidad y layout móvil/escritorio.
