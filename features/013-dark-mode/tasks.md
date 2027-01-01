# Tasks: Modo oscuro seleccionable

- [x] Definir tokens claros/oscuros y `@theme inline` con variables de runtime.
- [x] Ajustar mapa, popups, clusters, chevron y sombras en `globals.css` para ambos temas.
- [x] Crear `app/utils/theme.ts` (tipos, resolución, aplicación y script anti-flash).
- [x] Persistir `theme` en `preferences.ts` sin romper la versión 1.
- [x] Crear `ThemeSelector` accesible e integrarlo en `Header`.
- [x] Aplicar el script anti-flash en `layout.tsx`.
- [x] Sustituir rojos literales por tokens `danger-*` y `text-white` sobre acento por `on-accent`.
- [x] Asegurar que las opciones nativas de `<select>` sean legibles en ambos temas.
- [x] Añadir tests de tema, preferencias y selector.
- [x] Actualizar `DESIGN.md` y `constitution/ROADMAP.md`.
- [x] Verificar claro/oscuro/sistema en navegador; tests, lint y build.
