# Plan: Renderizado bajo demanda de popups del mapa

## Estado

Propuesto en la rama `feat/004-tailwind-redesign` (pendiente de implementar). Detalle de requisitos en `spec.md`. Depende de `003`, `006` y `007`; no requiere cambios de API ni de datos.

## Dependencia

Parte de `GasStationsMap` (`StationMarker`, `MapController`, clustering y `MapViewport`), de `StationCard` memoizado y de los props estables introducidos en `006`/`007`. Si `008-share-open-savings` se implementa antes, el botón compartir vive dentro de `StationCard` y se beneficia directamente de este cambio sin lógica adicional.

## Architecture

### 1. Apertura/cierre local del popup en `StationMarker`

- Mantener el `<Popup>` de `react-leaflet` enlazado al `<Marker>` para no romper `marker.openPopup()` ni el clic nativo.
- Renderizar su contenido condicionalmente:
  ```tsx
  const [popupOpen, setPopupOpen] = useState(false);

  const eventHandlers = useMemo(
    () => ({
      popupopen: () => setPopupOpen(true),
      popupclose: () => setPopupOpen(false),
    }),
    [],
  );
  ```
- Añadir `eventHandlers` al `<Marker>` (sin reemplazar los existentes) y mantener el `<Popup>` con:
  ```tsx
  <Popup autoPanPaddingTopLeft={popupPadding}>
    {popupOpen ? <StationCard ... /> : null}
  </Popup>
  ```
- El estado es local a cada `StationMarker`; al abrir un popup solo se actualiza ese componente y Leaflet sigue gestionando el cierre del popup anterior. No se eleva estado al padre ni se recalcula `visibleStations`/`clusters`.
- Alternativa si el montaje condicional dentro de `<Popup>` no actualiza el contenido de forma fiable en la versión instalada de `react-leaflet`: mantener un `openPopupId` en `GasStationsMap` actualizado por eventos `popupopen`/`popupclose` (o por clic) y pasar `isPopupOpen={openPopupId === station.IDEESS}`; en ambos casos el objetivo es que solo el popup activo monte `StationCard`.

### 2. Apertura programática y geometría del popup

- Verificar `MapController`: `marker.openPopup()` SHALL disparar `popupopen` y montar `StationCard` igual que el clic manual. Si el orden evento/estado requiere esperar al render, no cambiar `focusNonce` ni la API pública del mapa; ajustar solo el efecto interno si es imprescindible.
- Tras montar `StationCard`, actualizar la geometría del popup para que Leaflet mida el contenido real:
  - obtener la instancia de popup del marcador con `marker.getPopup()` y llamar `popup.update()` en un `useEffect` cuando `popupOpen` pase a `true` (o usar un callback ref del `Popup`);
  - conservar `autoPanPaddingTopLeft={popupPadding}`.
- No añadir un placeholder visible si el montaje es inmediato; si en pruebas reales se observa un frame vacío, usar un contenedor de tamaño mínimo solo durante ese frame, sin alterar el diseño final.

### 3. Estabilidad de props y memoización

- En `GasStationsMap`, garantizar que `onToggleFavorite`, `onShareStation`, `registerMarker` y `popupPadding` sigan siendo estables; no añadir estados que cambien en cada render del mapa.
- En `StationMarker`, mantener `useMemo` para `position`, `icon` (ya en el padre) y `eventHandlers`; `setPopupOpen` de `useState` es estable.
- No tocar las cachés de iconos de marcador/cluster ni la lógica de `getMarkerIcon`/`getClusterIcon`.

### 4. Tests

- Añadir/actualizar tests de `GasStationsMap` (con `react-leaflet` mockeado o eventos Leaflet simulados) para comprobar:
  - varios marcadores sin popup abierto → 0 `StationCard`/encabezados de estación en popup;
  - abrir el popup del primer marcador → exactamente 1 `StationCard` y sus acciones presentes;
  - cerrar → 0; abrir otro → solo el nuevo;
  - `focusedStation`/`focusNonce` abre el popup y monta su `StationCard`;
  - `eventHandlers` estables si se testea memoización.
- Revisar tests existentes de `StationCard`/popup que asumían contenido siempre montado y adaptarlos al nuevo flujo.
- No es obligatorio testear `popup.update()` con Leaflet real; cubrir la llamada con un mock si se extrae a un helper.

### 5. Medición y documentación

- Medir en navegador con una comunidad grande (por ejemplo Andalucía) en un zoom con al menos decenas/cientos de marcadores visibles:
  - número de `StationCard` montados antes/después (DOM: encabezados `h4` dentro de `.leaflet-popup`);
  - tiempo de commit/render inicial con React Profiler o panel Performance de Chromium, antes/después;
  - apertura por clic y por foco programático, cierre y reapertura.
- Documentar resultados en `## Verificación` de `spec.md`; actualizar `DESIGN.md` solo si hay cambio visible y `constitution/ROADMAP.md`/`docs/TESTING.md` al cerrar la feature.

## Files to Modify

| File | Change |
|---|---|
| `app/components/GasStationsMap/index.tsx`, `app/components/GasStationsMap/__tests__/*` | Montaje condicional del popup, eventos y `popup.update()` |
| `app/components/StationCard/__tests__/StationCard.test.tsx` (si aplica) | Ajustar tests de popup al nuevo ciclo de vida |
| `app/__tests__/page.test.tsx` (si aplica) | Verificar que el flujo de foco/URL sigue abriendo el popup |
| `DESIGN.md`, `docs/TESTING.md`, `constitution/ROADMAP.md` | Documentación y verificación al implementar |

## Testing Strategy

- **Componentes:** mock de `react-leaflet` o eventos DOM de Leaflet para simular `popupopen`/`popupclose`; contar `StationCard` y comprobar apertura programática.
- **Regresión:** tests actuales de `GasStationsMap`, `StationCard` y página; comprobar que clusters, iconos y foco no cambian.
- **Estática:** `npm test -- --run`, `npm run lint`, `npm run build`.
- **Navegador (Chromium):** contar popups montados y medir render inicial antes/después con zoom alto; verificar geometría y apertura/cierre en escritorio y móvil.
