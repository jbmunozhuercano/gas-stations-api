# Mejoras para gas-stations-api — Análisis revisado de UX/UI y rendimiento

> Revisión: 26-12-2026. Contrastado contra el código actual (`72739e7`).  
> Este documento sustituye la versión anterior, que contenía afirmaciones no verificadas o incorrectas.  
> Alcance: análisis y propuestas; no se ha modificado código de la app.

---

## 0. Resumen ejecutivo

Hallazgos verificados de mayor impacto (detalle en secciones 1–3):

| Prioridad | Hallazgo | Archivo(s) |
|-----------|----------|------------|
| **P0 UX** | El `trim()` en cada cambio impide escribir municipios con espacios (`San Sebastián` → `SanSebastián`). El test actual codifica este bug. | `InputField/index.tsx:33`, `page.tsx:185`, `InputField.test.tsx:104` |
| **P1 UX** | Tras un fallo de geolocalización el botón «Cerca de mí» queda **deshabilitado** y el input de municipio oculto: no se puede reintentar ni volver a buscar sin limpiar todo. En móvil no hay feedback visible de «Obteniendo…» porque `.label` está oculta. | `page.tsx:160-166,270-280`, `LocationButton.module.css` |
| **P1 UX** | No se renderiza estado de carga (la variable `loading` solo oculta `LocationInfo`), ni estado vacío, ni botón de reintento ante error. | `page.tsx:56,254-258,309` |
| **P1 perf** | `isStationOpen()` ejecuta `new Date().toLocaleString(... Europe/Madrid)` y parsea el horario en **cada llamada**; se llama en mapa, lista y popup por cada render. Teclear o marcar favorito dispara ~2N ejecuciones. | `stationHours.ts:86-115`, `GasStationsMap:150`, `StationList:113`, `StationCard:28` |
| **P1 perf** | Mapa y lista no están memoizados: cada tecla re-renderiza ambos; además `position={[lat, lon]}` crea un array nuevo que provoca `setLatLng()` en todos los marcadores. | `page.tsx:288-308`, `GasStationsMap/index.tsx:164-181` |
| **P1 perf/bug** | `fetchStations` no usa `AbortController`: hay condiciones de carrera al cambiar de CCAA y respuestas huérfanas al limpiar selección. | `page.tsx:92-118` |
| **P1 mapa** | Marcadores e iconos por defecto se cargan desde `unpkg.com` y `raw.githubusercontent.com`; falta atribución de OpenStreetMap en la capa de tiles. | `GasStationsMap/index.tsx:12-68,136` |
| **P2 UX** | Scroll automático (`scrollIntoView`) en cada cambio del input de municipio. | `page.tsx:184-197` |

Quick wins recomendados para primer lote: P0 espacios, P1 geolocalización, estados loading/vacío/error, `AbortController`, `isStationOpen` y scroll por tecla.

---

## 1. Revisión de las propuestas anteriores

| Propuesta anterior | Veredicto | Evidencia en código | Decisión |
|--------------------|-----------|---------------------|----------|
| «InputField sin debounce: cada tecla dispara la API ministerial» | **Incorrecto** | `page.tsx:120-126` ya define `debounce(..., 300)`; `fetchStations` solo se ejecuta en el `useEffect` que depende de `regionCode` (`page.tsx:107-118`). El filtrado por municipio es local sobre `stations` ya cargadas (`page.tsx:134-144`). | Mantener debounce (valorar bajarlo a 150–200 ms). El problema no es la red, sino el re-render de mapa/lista y el coste de `isStationOpen`. |
| «InputField: regex + feedback rojo *Inválido*» | **Parcial / replantear** | La regex existe (`InputField:31`) y bloquea apóstrofos de nombres reales (`L'Hospitalet de Llobregat`, `L'Eliana`, `L'Alcora`) y dígitos; los caracteres no válidos se ignoran sin explicación. El `trim()` en `InputField:33` además rompe municipios con espacios (ver U1). | No mostrar error rojo por carácter; el buscador no necesita restringir entrada. Permitir texto libre con `maxLength`, normalizar (tildes/mayúsculas) al filtrar y dar feedback de resultados. |
| «LocationButton usa FontAwesome CDN externo (~20 KB)» | **Incorrecto en el mecanismo** | FontAwesome está instalado como paquete npm (`package.json:15-17`) y se importa en `LocationButton`, `ClearButton` y `Prefooter`. No hay petición a CDN. | Sí es factible eliminar la dependencia usando **SVG inline** (2 iconos en cliente + 6 en `Prefooter`). Beneficio de bundle y dependencias, a medir; no es ahorro de una petición de red. |
| «LocationButton timeout >3s y error silencioso; fallback con SVG genérico» | **Parcial** | El timeout real es **10 s** con `enableHighAccuracy: true` (`useGeolocation.ts:79-83`). El error **sí** se muestra arriba (`page.tsx:254-258`), pero lejos del botón; tras el error el botón queda deshabilitado y el input oculto; en móvil la etiqueta «Obteniendo…» no se ve (`.label { display: none }`). | El fallback de icono no resuelve el problema. Propuesta ajustada (U4): `timeout` 6–8 s, `enableHighAccuracy: false` (basta para radio de 3 km), no activar `useLocation` hasta tener coordenadas, permitir reintento, spinner visible + `aria-busy` y mensaje junto al botón. |
| «Iconos del mapa desde CDN externo → latencia/fallos» | **Correcto** | `GasStationsMap:12-68` usa `unpkg.com` y `raw.githubusercontent.com` para iconos y sombra. | Servir los iconos desde `public/` o usar `L.divIcon` con SVG inline. Mantener el fix de `L.Icon.Default.prototype._getIconUrl` que indica `AGENTS.md`. |
| «StationCard ~4 KB y popups de todas las estaciones renderizados sin lazy loading» | **No verificado / parcialmente incorrecto** | `react-leaflet` monta el contenido de `<Popup>` mediante portal cuando existe `_contentNode`, es decir, al abrir el popup (`@react-leaflet/core/lib/overlay.js`). No hay medición de 4 KB. | No optimizar esto a ciegas. El coste real está en `isStationOpen`, re-renders de mapa/lista y número de marcadores; medir con React Profiler. |
| «Sin caché local; usar localStorage persistente permanente por municipio» | **Correcto en parte** | No existe caché de estaciones por CCAA; cada cambio de región refetch. | Caché en **memoria** por CCAA con TTL (p. ej. 10–15 min, datos que se publican diariamente) y cancelación de peticiones. Persistir en `localStorage`/`sessionStorage` es arriesgado por cuota (~5 MB) con CCAA grandes y por precios caducados; valorar solo `sessionStorage` cabiendo o IndexedDB. |
| «Utils sin memoización» | **Parcial** | `filteredStations`, `averagePrice`, `filteredCenter`, `mapCenter`, `zoom` ya usan `useMemo` en `page.tsx`. | Faltan memoizaciones de mayor impacto: `isStationOpen`, parser de horarios, datos derivados de estaciones, componentes mapa/lista y referencias de marcadores. |
| «Redis/optimizaciones RSC/LLR» (título introductorio) | **No aplica como estaba formulado** | La app es un único cliente (`app/page.tsx` con `'use client'`); los datos se obtienen del navegador por CORS y el ministerio bloquea IPs extranjeras (incluido Vercel). | No proponer caché servidor ni proxy. Optimizar en cliente: JS cargado, renders, red del navegador y UX. |

---

## 2. Rendimiento — propuestas factibles

### R1. `isStationOpen` es el coste oculto principal (P1, alto impacto, factible directo)

**Problema verificado**
- `isStationOpen` (`app/utils/stationHours.ts:86-115`) crea un `Date` y llama a `toLocaleString('en-US', { timeZone: 'Europe/Madrid' })` en **cada invocación**, además de parsear el texto de horario con regex.
- Se invoca por estación en `GasStationsMap` (línea 150), en `StationList` (línea 113) y en `StationCard` (línea 28) cada vez que el componente se renderiza.
- Teclear en el input actualiza `inputValue` en `Home`, lo que re-renderiza `GasStationsMap` y `StationList` con las mismas estaciones y repite ~2N cálculos por tecla.

**Propuesta**
1. Calcular el reloj de Madrid **una vez** por render (o por minuto) con un `Intl.DateTimeFormat` cacheado a nivel de módulo.
2. Cachear el resultado de `parseSchedule(horario)` en un `Map` por string de `Horario` (muchas estaciones comparten horario).
3. Derivar una vez en `page.tsx` una lista enriquecida (`lat`, `lon`, precio numérico, `isOpen`) con `useMemo` y pasarla a mapa/lista/popup.
4. Opcional: refrescar el estado abierto/cerrado cada 60 s (o al volver a foco) para que no quede obsoleto en una sesión larga.

```ts
// stationHours.ts — idea: una sola conversión de hora y caché de parseo
const madridFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Madrid',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function getMadridClock(now: Date): { day: number; minutes: number } {
  // extraer weekday/hour/minute de formatToParts(...)
}

const scheduleCache = new Map<string, ReturnType<typeof parseSchedule>>();

export function isStationOpen(
  horario: string | null | undefined,
  clock: { day: number; minutes: number },
): boolean | null { /* usa scheduleCache y clock */ }
```

**Factibilidad**: directa, sin dependencias. Actualizar tests de `stationHours` si cambia la firma (o mantener parámetro opcional con valor por defecto para no romper tests).  
**Riesgo**: bajo; cuidado con el cambio de día/minuto y con hidratación (hoy ya es client).

---

### R2. Evitar re-render de mapa y lista en cada tecla; referencias estables en marcadores (P1, factible directo)

**Problema verificado**
- `GasStationsMap` y `StationList` no están envueltos en `React.memo`; `Home` re-renderiza ambos en cada cambio de estado (`inputValue`, favoritos, etc.).
- En `GasStationsMap:164-181`, cada `<Marker>` recibe `position={[lat, lon]}` nuevo en cada render. `react-leaflet` compara referencias (`props.position !== prevProps.position`) y llama a `setLatLng` en todos los marcadores aunque no se hayan movido.
- El `ref` callback inline (líneas 168-172) se recrea en cada render.

**Propuesta**
- Envolver `GasStationsMap` y `StationList` en `React.memo` (las props ya son estables en su mayoría: `onStationClick` y `handleToggleFavorite` usan `useCallback`; `filteredStations` está memoizado).
- Extraer un `StationMarker` memoizado que construya `position` con `useMemo` (o precalcular `[lat, lon]` en los datos derivados) y pase un `ref` estable.
- Pasear favoritos como `Set` o memoizar `favorites.includes` por render si crece la lista.
- Opcional: `useDeferredValue` para el render de la lista si se mantiene el filtrado optimista; el debounce de 300 ms ya evita trabajo por tecla en `filteredStations`.

**Factibilidad**: directa, sin dependencias. Verificar con React Profiler antes/después.  
**Riesgo**: bajo. Cuidado con no romper la actualización de popups al cambiar de estación enfocada.

---

### R3. Marcadores del mapa: no renderizar toda la CCAA de una vez (P1, impacto alto en regiones grandes, coste medio)

**Problema verificado**
- Al seleccionar una CCAA sin búsqueda, `filteredStations` devuelve todas las estaciones de la comunidad (`page.tsx:134-144`) y `GasStationsMap` crea un marcador DOM de Leaflet por estación (`stations.map`, línea 143). En CCAA grandes son cientos/miles de nodos y cálculos.

**Propuesta (alternativas a elegir según métricas)**
1. **Clustering**: `leaflet.markercluster` (requiere dependencia + CSS) o `supercluster` (cálculo y render propio). Agrupa por zoom y reduce marcadores en pantalla.
2. **Viewport filtering**: renderizar solo marcadores dentro de `map.getBounds()` con `useMapEvents`, recalculando en `moveend`/`zoomend`. Sin dependencias, pero más código de sincronización y re-renders en paneo.
3. **Producto**: mostrar todos los marcadores solo tras búsqueda/ubicación; al elegir CCAA, exigir municipio o ubicación. Es la opción más barata, pero cambia la UX actual (mapa de comunidad visible).

**Factibilidad**: 1 y 2 medias; 3 directa pero requiere decisión de producto.  
**Riesgo**: medio (clustering añade dependencia; viewport filtering puede sentirse “parpadeante” si no se suaviza).

---

### R4. Peticiones: cancelación, timeouts, caché y errores de `Select` (P1, bug real + rendimiento, factible directo)

**Problema verificado**
- `fetchStations` (`page.tsx:92-105`) no acepta `AbortSignal` ni tiene timeout. Si se cambia de CCAA rápidamente, una respuesta antigua puede sobrescribir la nueva. Si se limpia la región (`setRegionCode('')` en el effect, línea 115-116), el fetch en curso sigue y puede llamar a `setStations` con datos huérfanos.
- No hay caché por región: volver a una CCAA ya consultada repite la descarga.
- `Select` (`Select/index.tsx:31-45`) descarga las comunidades al montar, sin caché ni estado de error/retry; si falla, el desplegable queda solo con «Comunidad» y un `console.error`.
- No hay `preconnect`/`dns-prefetch` al dominio del ministerio.

**Propuesta**
```ts
useEffect(() => {
  if (!regionCode) {
    setStations([]);
    return;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort('timeout'), 12_000);
  // ... fetch(url, { signal: controller.signal })
  // en catch: ignorar si el abort vino del cleanup; mostrar error si fue timeout/red
  return () => {
    clearTimeout(timeout);
    controller.abort();
  };
}, [regionCode]);
```
- Caché en memoria `Map<regionCode, { timestamp, data }>` con TTL configurable (p. ej. 10–15 min). Al volver a una región dentro del TTL, mostrar datos al instante y opcionalmente revalidar en segundo plano.
- `Select`: cachear la promesa de comunidades a nivel de módulo (evita refetch si se remonta) y mostrar estado de error con reintento.
- Añadir `<link rel="preconnect" href="https://energia.serviciosmin.gob.es" crossOrigin="anonymous">` en `layout.tsx` (y considerar `dns-prefetch` para el tile server de OSM).
- Diferenciar `AbortError` de error real de red/HTTP; en error mostrar botón «Reintentar».

**Factibilidad**: directa. `AbortSignal.timeout`/`AbortSignal.any` son estándar en navegadores modernos; si se quiere máxima compatibilidad, temporizador manual + `AbortController`.  
**Riesgo**: bajo. Respetar la restricción de no hacer proxy servidor (IP española en navegador).

---

### R5. Carga inicial de Leaflet y tiles antes de elegir CCAA (P2, medible, factible directo)

**Problema verificado**
- `GasStationsMap` se importa con `dynamic(..., { ssr: false })` (`page.tsx:21-27`) pero se monta siempre. Sin región seleccionada ya descarga el chunk de Leaflet + `react-leaflet` y solicita tiles de OSM centrados en España.

**Propuesta**
- Renderizar el placeholder (o un mapa estático/ilustración ligera) hasta que el usuario seleccione una CCAA; montar `GasStationsMap` condicionalmente o tras `requestIdleCallback`/`IntersectionObserver`.
- Mantener `ssr: false` y el fix de iconos de Leaflet.
- Medir LCP, JS transferido y peticiones antes/después; si el mapa forma parte del valor inicial en escritorio, valorar al menos retrasar tiles hasta tener datos.

**Factibilidad**: directa y reversible.  
**Riesgo**: bajo; decisión de UX (enfoque *map-first* actual en escritorio).

---

### R6. Lista de estaciones: animación por item y render completo (P2, factible, valorar virtualización)

**Problema verificado**
- `StationList` renderiza todos los `visibleStations` con un `motion.div` por item, animación escalonada, `whileHover`, `whileTap` y `AnimatePresence` (`StationList/index.tsx:100-196`). Una búsqueda amplia o una lista de favoritos grande puede renderizar cientos de nodos y animaciones JS.
- En móvil, `.listContainer` usa `overflow-y: visible`, alargando la página.
- La dependencia `motion` se usa únicamente en este componente.

**Propuesta**
- Sustituir animaciones por item por transiciones CSS ligeras o animar solo los primeros N elementos; eliminar la dependencia `motion` si no se usa en otro sitio.
- Limitar la lista inicial (p. ej. 50) con «Ver más» o virtualizar (`content-visibility: auto` como solución CSS barata; `@tanstack/react-virtual` si se necesita ventana dinámica).
- Mantener favoritos fijados arriba y evitar recalcular `isStationOpen` por item (ver R1).
- Memoizar el item de lista si la lista permanece completa.

**Factibilidad**: CSS/límite directo; virtualización requiere dependencia y ajustar tests (los tests actuales usan 3 estaciones, compatibles).  
**Riesgo**: bajo/medio (scroll y accesibilidad de la lista virtualizada).

---

### R7. Parsing y ordenación redundantes (P3, factible directo)

**Problema verificado**
- El comparador de `StationList` (`líneas 41-59`) vuelve a parsear el precio (`parseFloat(String(...).replace(',', '.'))`) en cada comparación de `sort` y usa `favorites.includes` por item.
- `page.tsx` recalcula coordenadas en `filteredCenter` (204-216), `GasStationsMap` las vuelve a parsear por marcador (144-146) y `StationList` parsea el precio de nuevo (115).
- `filterStationsByDistance` calcula Haversine sobre todas las estaciones, sin prefiltrado por caja envolvente.

**Propuesta**
- Derivar en `page.tsx` una lista enriquecida con `lat`, `lon`, `price` numérico e `isOpen` (aprovecha R1) y reutilizarla en mapa/lista/centro.
- Ordenar con el precio numérico precalculado; usar un `Set` de favoritos para búsquedas O(1).
- En `filterStationsByDistance`, descartar antes del Haversine las estaciones fuera de una caja envolvente (`radio` convertido a grados) y validar que las coordenadas existan.

**Factibilidad**: directa.  
**Riesgo**: bajo. No sobre-optimizar sin medir; N típico tras filtrar suele ser pequeño, pero al listar una CCAA completa sí importa.

---

### R8. Dependencias optimizables (P3, medir antes/después)

- **FontAwesome** (`@fortawesome/fontawesome-svg-core`, `free-solid-svg-icons`, `react-fontawesome`): sustituir los 8 iconos por SVG inline (coherente con `DESIGN.md`, que ya define iconos SVG en línea). Elimina 3 paquetes, su JS y la inyección de estilos en runtime.
- **`lodash/debounce`**: hoy el import es específico y el tree-shaking funciona, pero puede sustituirse por un `useDebouncedCallback`/debounce propio de ~10 líneas y retirar `lodash` y `@types/lodash`.
- **`motion`**: ver R6.
- Medir con el output de `npm run build` o un analizador (no instalado actualmente); no dar cifras estimadas como hechos.

**Factibilidad**: directa; bajo impacto si el bundle ya es pequeño, por eso P3.

---

## 3. UX/UI — propuestas factibles

### U1. Bug P0: no se pueden escribir municipios con espacios (factible directo)

**Problema verificado**
- `InputField:33` llama a `onInputChange(value.trim())`; `page.tsx:185` guarda ese valor recortado en `inputValue`, que es el `value` controlado del input (`page.tsx:276`). Al escribir un espacio al final, el espacio desaparece antes de la siguiente letra: «San » → «San» → al escribir «S» queda «SanS».
- Afecta a cualquier municipio de varias palabras (`San Sebastián`, `Alcalá de Henares`, `Pozuelo de Alarcón`, `El Puerto de Santa María`).
- El test `InputField.test.tsx:104-119` («trims trailing spaces from input») valida este comportamiento, por lo que debe actualizarse junto con el fix.

**Propuesta**
- No recortar en `InputField` ni en el estado que alimenta el `value` visible: `onInputChange(e.target.value)`.
- Recortar y normalizar solo al construir el término de filtrado (`searchTerm` ya está separado de `inputValue` en `page.tsx`).
- Actualizar el test para verificar que se conservan los espacios intermedios y finales mientras se escribe.

**Factibilidad**: directa; es probablemente el arreglo UX con mejor relación coste/beneficio.

---

### U2. Búsqueda de municipio más tolerante y útil (P1, factible directo)

**Problema verificado**
- La regex `/^[a-zA-ZáéíóúñüÁÉÍÓÚÑÜ\s]*$/` (`InputField:31`) descarta silenciosamente apóstrofos (`L'Hospitalet de Llobregat`, `L'Eliana`, `L'Alcora`), guiones y dígitos.
- El filtro usa `s['Municipio'].toLocaleLowerCase().includes(term)` (`page.tsx:141-143`): no es insensible a tildes («avila» no encuentra «Ávila») y no busca por código postal ni por rótulo de estación.

**Propuesta**
- Permitir texto libre (sin regex restrictiva) con `maxLength` razonable (p. ej. 40–50); sanitizar solo al filtrar. El input no se envía a ningún servidor, no hay riesgo de inyección.
- Normalizar para comparar: `valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()`.
- Mantener búsqueda por `Municipio` (principal) y, opcionalmente, extender a `Rótulo` y `C.P.`; si se amplía, actualizar `placeholder` y `aria-label` para no prometer solo municipio.
- Reducir el debounce de filtrado a 150–200 ms (la lista ya está en memoria) o mantener 300 ms si se prefiere menos trabajo; medir.
- Feedback de resultados accesible: «X gasolineras encontradas» en `LocationInfo` o contador junto al input.

**Factibilidad**: directa. Actualizar tests de `InputField` (el test «filters non-alphabet characters» dejará de aplicar).  
**Riesgo**: bajo.

---

### U3. Estados de carga, vacío y error con recuperación (P1, factible directo)

**Problema verificado**
- `loading` existe (`page.tsx:56,93,103`) pero no se renderiza ningún indicador; solo se usa para ocultar `LocationInfo` (`page.tsx:309`). Al seleccionar una CCAA grande, la UI parece congelada mientras descarga y parsea JSON.
- Si la búsqueda no devuelve estaciones, `StationList` no se muestra (`isVisible` falso) y `LocationInfo` tampoco: la pantalla queda vacía sin explicación.
- Un error solo muestra un `<p role="alert">` arriba (`page.tsx:254-258`) sin opción de reintentar.

**Propuesta**
- Indicador de carga accesible (`role="status"`, `aria-live="polite"` o `aria-busy` en la zona de resultados) siguiendo el patrón «Loading Indicator» que ya describe `DESIGN.md` (pulso de opacidad en esmeralda). Evitar animaciones complejas.
- Estado vacío contextual: «No hay gasolineras para “X” en esta comunidad» o «No hay gasolineras en 3 km a tu alrededor», con acción para limpiar el filtro.
- Error con botón «Reintentar» que repita la última petición fallida; mantener `role="alert"` y asociarlo al contexto.
- Deshabilitar controles dependientes mientras carga si procede (sin bloquear el tecleo).

**Factibilidad**: directa; encaja con el sistema de diseño existente.

---

### U4. Geolocalización: desbloqueo tras error y feedback visible en móvil (P1, bug UX, factible directo)

**Problema verificado**
- `handleLocationClick` (`page.tsx:160-166`) activa `useLocation = true` antes de obtener posición. Si la geolocalización falla (permiso denegado, timeout), se cumple `useLocation && !latitude && !longitude`, por lo que `LocationButton` queda deshabilitado (`page.tsx:270`) y `InputField` permanece oculto (`page.tsx:272`). El usuario no puede reintentar ni volver a buscar por municipio sin usar «Limpiar» o cambiar de CCAA.
- En móvil, `LocationButton.module.css` oculta `.label` (`display: none`), así que el cambio de texto a «Obteniendo…» no se ve; solo se percibe una opacidad del botón.
- `useGeolocation` usa `enableHighAccuracy: true` y `timeout: 10000` (`useGeolocation.ts:79-83`): más lento y más consumo de batería para un radio de solo 3 km.

**Propuesta**
- Activar `useLocation` solo cuando lleguen coordenadas válidas (o resetearlo a `false` si hay error), de modo que el botón vuelva a estar habilitado para reintentar y el input de municipio reaparezca si falla.
- Añadir estado visible de carga en el botón (spinner CSS/sutil + `aria-busy="true"`), imprescindible en móvil donde no se muestra el texto. Mantener el texto «Obteniendo…» en escritorio.
- Mostrar el error de ubicación junto a los controles o en un toast accesible, no solo en la parte superior; `aria-describedby` en el botón.
- Bajar `timeout` a ~6–8 s y usar `enableHighAccuracy: false` (suficiente para 3 km; valorar permitir alta precisión solo si el usuario lo pide). Mantener `maximumAge` (5 min está bien).
- Permitir al usuario volver a la búsqueda por municipio sin limpiar la CCAA.
- Nota técnica: si el usuario ignora el prompt de permiso del navegador, el `timeout` de la API de geolocalización no siempre se dispara; se puede complementar con la Permissions API (`navigator.permissions.query({ name: 'geolocation' })`) para reflejar estado denegado, pero no controla el prompt abierto. Documentar esta limitación.

**Factibilidad**: directa; actualizar/añadir tests de `useGeolocation` y de interacción en `page`.  
**Riesgo**: bajo.

---

### U5. Scroll automático en cada tecla (P1/P2, factible directo)

**Problema verificado**
- `handleInputChange` (`page.tsx:184-197`) hace `mapRowRef.current?.scrollIntoView(...)` dentro de un `setTimeout(150)` en **cada cambio** del input, además de limpiar error. En móvil el teclado abierto + salto de scroll resulta molesto y puede ocultar el propio input/lista. Los timers no se limpian al desmontar ni al disparar otro cambio.
- `handleStationClick` (`page.tsx:146-158`) usa otro `setTimeout(150)`; aquí el scroll al pulsar una estación sí tiene sentido, pero puede ejecutarse tras un desmontaje.

**Propuesta**
- Eliminar el scroll en `handleInputChange`; si se quiere acompañar la búsqueda, hacerlo una sola vez dentro del callback debounced al cambiar el término o al recibir resultados, no por tecla.
- Mantener el scroll/flyTo al seleccionar una estación.
- Guardar los timers en refs y limpiarlos en cleanup; o mejor usar `requestAnimationFrame` tras el render.

**Factibilidad**: directa. Revisar tests existentes de interacción si los hubiera.

---

### U6. Mapa: atribución, accesibilidad de marcadores y encuadre (P1/P2, factible directo)

**Problema verificado**
- `TileLayer` (`GasStationsMap:136`) no tiene prop `attribution`: falta la atribución de OpenStreetMap, requerida por su política de uso.
- Los marcadores no llevan `title`/`alt` descriptivos con el nombre de la estación; Leaflet permite `title` y `alt` en las opciones del marcador.
- El encuadre usa centro medio calculado (`filteredCenter`, `page.tsx:204-216`) y zooms fijos (`page.tsx:229-234`): con resultados dispersos pueden quedar fuera de pantalla; al buscar, zoom 10 puede ser demasiado lejos o cerca según la comunidad.
- Los iconos se cargan desde dominios externos (ver sección 1). En `GasStationsMap` conviven `L.Icon` personalizados con el fix de icono por defecto; conservar dicho fix por si se usa el icono por defecto.

**Propuesta**
- Añadir atribución: `attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'`.
- Servir iconos locales (`public/markers/`) o crear un `L.divIcon` con SVG inline (sin peticiones de imagen, escalable y con color por CSS). Mantener tamaños/anclas actuales.
- Añadir `title`/`alt` con `station.Rótulo` a cada marcador.
- En lugar de centro medio + zoom fijo, usar `map.fitBounds` con `padding` sobre las estaciones filtradas cuando cambie el conjunto (y `flyTo` al enfocar una estación). Mantener el comportamiento actual si el usuario ya ha interactuado, o botón «Centrar resultados».
- Validar que las coords sean finitas y dentro de rangos razonables antes de añadir el marcador.

**Factibilidad**: directa (atribución, alt, fitBounds, assets locales). `divIcon` es directo también.  
**Riesgo**: bajo; verificar que los tests de mapa (si existen) y el CSS de popups no dependan de las URLs actuales.

---

### U7. Comportamiento de «Limpiar» (P3, decisión de producto)

- `ClearButton` ejecuta `clearSelections` (`page.tsx:168-177`), que borra región, estaciones, búsqueda, ubicación y estación enfocada. Si el usuario solo quiere probar otro municipio, debe volver a seleccionar la CCAA.
- Propuesta: valorar separar «Limpiar búsqueda/ubicación» de «Cambiar comunidad», o al menos conservar la región al pulsar limpiar cuando ya hay una seleccionada. Revisar tests y expectativas de producto antes de cambiarlo.

---

### U8. Lista de estaciones: accesibilidad y favoritos en móvil (P2/P3)

**Problema verificado**
- Cada item de `StationList` es un `<motion.div role="button" tabIndex={0}>` que contiene a su vez un `<button>` (corazón de favorito): hay un control interactivo anidado dentro de un elemento con rol `button`, lo que es HTML inválido y confuso para lectores de pantalla.
- Los favoritos solo se muestran sin búsqueda en escritorio (`showFavoritesOnly = isDesktop && !searchActive`); en móvil no hay forma de ver la lista de favoritos sin iniciar una búsqueda. Los tests actuales (`StationList.test.tsx:143`) confirman que es el comportamiento esperado hoy.

**Propuesta**
- Reestructurar el item: contenedor no interactivo (`<article>`/`<li>`) con un `<button>` principal para «Ver en el mapa» y el `<button>` de favorito como hermano; mantener navegación por teclado y `aria-label`.
- Decidir si en móvil se ofrece acceso a favoritos (botón/lista) o se documenta la limitación; si se añade, actualizar tests.
- `AnimatePresence` y `whileHover` no deben ser la única señal visual de interacción; el foco visible ya existe en `globals.css:95-98`.

**Factibilidad**: directa; requiere actualizar tests de `StationList`.

---

### U9. StationCard: enlace a Google Maps y renderizado de horario (P2, factible directo)

**Problema verificado**
- El enlace a Google Maps se deshabilita para estaciones cerradas (`StationCard:114-127`: `aria-disabled`, `tabIndex={-1}`, clase deshabilitada). Un usuario puede querer ver la ubicación o planificar una ruta a una estación que abrirá más tarde; bloquearlo no es necesario y además usa `aria-disabled` sobre un `<a>` con `href` real.
- `Horario` se renderiza con `dangerouslySetInnerHTML` usando `sanitizeHtml`, que escapa `<`/`>` y luego reintroduce `<br />` (`sanitizeHtml.ts:1-6`). Aunque los datos vienen de la API oficial, es más simple y seguro renderizar en JSX.
- Etiquetas «Gasoleo A» / «Gasoleo Prem.» sin tilde (detalle de copy) y estructura de encabezados `h4`/`h5` dentro de popups.
- El enlace `<a>` envuelve un `<h5>Google Maps</h5>`; es mejor un enlace/botón con texto y estilo, no un encabezado dentro de un enlace.

**Propuesta**
- Permitir abrir siempre Google Maps (o mostrar un aviso de «Cerrada ahora» sin bloquear el enlace).
- Renderizar el horario dividiendo por `;` y devolviendo `<>...</>` con `<br />` en JSX; eliminar `dangerouslySetInnerHTML` y `sanitizeHtml` de estos componentes si no se usa en otro sitio (revisar `StationList` también).
- Unificar copy con tildes («Gasóleo A», «Gasóleo Premium») y revisar jerarquía de encabezados.
- Añadir `rel="noopener noreferrer"` ya está; mantenerlo.

**Factibilidad**: directa. Actualizar tests de `StationCard` si comprueban el enlace deshabilitado.

---

### U10. Selector de comunidad: carga y error visibles (P1/P2, factible directo)

- `Select` (`Select/index.tsx:31-45`) no muestra estado mientras carga ni si falla el fetch de comunidades; el desplegable queda inutilizable sin explicación.
- Propuesta: estado `loading`/`error`, opción deshabilitada «Cargando comunidades…» / mensaje de error con reintento, y caché de la promesa para evitar peticiones repetidas. Unir con la caché/descarga de R4.
- Mientras no hay CCAA, el input y demás controles están deshabilitados sin pista textual: considerar texto de ayuda breve o `disabled` con `title`/`aria-describedby`.

---

### U11. Detalles de copy y toast de resultados (P3, directo)

- `LocationInfo`: «1 gasolineras» → pluralizar («1 gasolinera» / «N gasolineras»); el toast se oculta a los 5 s (`LocationInfo:17-23`), por lo que el resumen de precio medio desaparece. Valorar mantenerlo accesible en un panel o al pasar el foco.
- Formato de precios: se muestran valores de la API con coma; el precio medio usa `toFixed(2).replace('.', ',')`. Unificar el formato en un helper si se toca.
- Revisar `Header`/`Prefooter` para coherencia de fechas y roles; ya son componentes servidor y no hay problema de rendimiento relevante.
- `Prefooter` contiene texto SEO e iconos; al pasar a SVG inline (R8) se mantiene el diseño sin dependencia de FontAwesome.

---

### U12. Carga inicial y percepción (P2, medible)

- `loading` del mapa es un bloque de color plano (`mapPlaceholder`). Mantener estabilidad de layout (ya tiene alturas por breakpoint) y añadir, si se desea, un indicador textual discreto mientras carga la CCAA.
- El texto SEO (`Prefooter`) y el `Footer` son componentes servidor; no bloquear la interacción con ellos. No hay necesidad de RSC adicional mientras los datos se obtengan en cliente.
- Medir Core Web Vitals móviles (LCP, INP, CLS) antes de introducir más cambios de carga condicional (R5).

---

## 4. Plan sugerido por lotes

**Lote 0 — bugs UX y red (rápido, bajo riesgo)**
1. U1 espacios en `InputField` + actualizar test.
2. U4 desbloqueo de geolocalización tras error, spinner/`aria-busy`, timeout y precisión.
3. U3 estados loading / vacío / error con reintento.
4. R4 `AbortController`, timeout, caché por región y manejo de errores en `Select`.
5. U5 quitar scroll por tecla y limpiar timers.

**Lote 1 — rendimiento real (medir con React Profiler)**
1. R1 `isStationOpen` con reloj único y caché de horarios; lista enriquecida.
2. R2 `React.memo` en mapa/lista y `StationMarker` con posición/ref estables.
3. R7 parsing/ordenación derivados y Haversine con prefiltro.
4. R3 clustering o viewport filtering para CCAA grandes (decidir tras medir).

**Lote 2 — assets, mapa y búsqueda**
1. U6 iconos locales/`divIcon`, atribución OSM, `title`/`alt`, `fitBounds`.
2. U2 búsqueda libre, normalización de tildes y municipio/rótulo/CP.
3. U9 `StationCard` (enlace Maps, horario en JSX, copy).
4. U10 estados del selector de comunidades.
5. R5 carga diferida del mapa si las métricas lo justifican.

**Lote 3 — optimizaciones y pulido**
1. R6 limitar/virtualizar lista y retirar `motion` o reducir animaciones.
2. R8 retirar FontAwesome con SVG inline y sustituir `lodash/debounce` propio.
3. U8 accesibilidad de la lista y decisión sobre favoritos en móvil.
4. U7 comportamiento de «Limpiar», U11 copy/plurales y U12 medición final.

**Verificación continua**
- `npm test` y actualizar tests que codifican comportamientos a cambiar (`InputField.test.tsx:104`, `StationList.test.tsx:143`, y los que cubran `StationCard`/geolocalización).
- `npm run lint` y `npm run build` tras cada lote.
- Medir antes/después: tiempos de commit con React Profiler, Lighthouse móvil, peticiones de red y tamaño de chunks en `.next`/consola de build. No incluir cifras estimadas como si fueran medidas.

---

## 5. Restricciones y notas técnicas a respetar

- **Datos solo desde el navegador**: la API del ministerio responde a IPs españolas; IPs de datacenter (Vercel) sufren timeout. No proponer rutas proxy ni caché en servidor.
- **Leaflet**: `GasStationsMap` debe seguir importándose con `ssr: false`; no eliminar el fix de `L.Icon.Default.prototype._getIconUrl` (ver `AGENTS.md`).
- **Decimales con coma**: cualquier parseo de coordenadas/precios desde la API debe usar `.replace(',', '.')` antes de `parseFloat`.
- **CSS Modules y DESIGN.md**: nuevas UI deben seguir paleta, tipografía (Smooch Sans), radios, foco esmeralda, `prefers-reduced-motion` y evitar animaciones complejas; el patrón de loading ya está definido en `DESIGN.md` (pulso de opacidad esmeralda).
- **Tests**: framework Vitest + React Testing Library; los tests viven en `__tests__/` junto a cada componente. Cualquier cambio de comportamiento debe reflejarse en ellos.
