import { JSX, ReactNode } from 'react';

function SeoIcon({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      aria-hidden="true"
      focusable="false"
      className={`inline-block h-[1.1em] w-[1.1em] shrink-0 align-[-0.18em] ${className}`}
    >
      {children}
    </svg>
  );
}

const gasPumpPath = (
  <path d="M4 21V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v17H4zm2-15h6v4H6V6zm11-1h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-1v-2h1V7h-1V5zM8 13h2v5H8v-5z" />
);

const carPath = (
  <path d="M5 11 6.5 6.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11a2 2 0 0 1 2 2v4h-2v2h-3v-2H8v2H5v-2H3v-4a2 2 0 0 1 2-2zm2.2-1h9.6l-1-3H8.2l-1 3zM6 13.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm12 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
);

const searchPath = (
  <path d="M10 2a8 8 0 1 0 4.9 14.3l5.4 5.4 1.4-1.4-5.4-5.4A8 8 0 0 0 10 2zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" />
);

const checkPath = (
  <path d="M9.5 17.6 4 12.1l1.4-1.4 4.1 4.1L18.6 5.7 20 7.1 9.5 17.6z" />
);

const thumbTackPath = (
  <path d="m15 3 6 6-1.4 1.4-1.6-.4-4.3 4.3.8 3.5-1.5 1.5-4.7-4.7L3 20l-1-1 4.4-5.3-4.7-4.7L3.2 7.5l3.5.8 4.3-4.3-.4-1.6L15 3z" />
);

const bullhornPath = (
  <path d="M20 3v14l-7-3H8v4a2 2 0 0 1-2 2H5v-6H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h9l7-3zm-2 3.3L13 8.5V12l5 2.2V6.3zM8 16v2h1v-2H8z" />
);

const h3Class =
  'mt-9 flex items-start gap-2.5 text-base font-semibold tracking-[-0.01em] text-ink sm:text-lg';

const paragraphClass =
  'mt-3 max-w-3xl text-[0.95rem] leading-7 text-ink-soft sm:text-base';

const legendItems = [
  {
    color: 'green',
    label: 'Verde',
    dot: 'bg-signal-green',
    text: 'text-signal-green',
    description:
      'Precio por debajo de la media para el tipo de combustible seleccionado.',
  },
  {
    color: 'yellow',
    label: 'Amarillo',
    dot: 'bg-signal-yellow',
    text: 'text-signal-yellow',
    description:
      'Precio igual a la media para el tipo de combustible seleccionado.',
  },
  {
    color: 'red',
    label: 'Rojo',
    dot: 'bg-signal-red',
    text: 'text-signal-red',
    description:
      'Precio por encima de la media para el tipo de combustible seleccionado.',
  },
  {
    color: 'grey',
    label: 'Gris',
    dot: 'bg-signal-grey',
    text: 'text-signal-grey',
    description: 'La gasolinera está cerrada en ese momento.',
  },
];

/**
 * The SeoText component displays the SEO text for the app.
 *
 * @returns {JSX.Element} The SeoText component.
 */

export function SeoText(): JSX.Element {
  return (
    <section className="border-t border-line bg-surface px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-[1040px]">
        <h2 className="max-w-3xl text-[1.65rem] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[2rem]">
          <SeoIcon className="mr-2 align-[-0.16em] text-accent">
            {gasPumpPath}
          </SeoIcon>
          Precios de gasolina y diésel en España - encuentra la gasolinera más
          barata cerca de ti
        </h2>

        <p className={paragraphClass}>
          ¿Buscas <strong className="font-medium text-ink">las gasolineras más baratas en España</strong>?
          Consulta en tiempo real el{' '}
          <strong className="font-medium text-ink">precio de la gasolina y el diésel</strong> en todas las
          estaciones de servicio del país. Ahorra en cada repostaje con nuestra
          herramienta fácil y rápida. <SeoIcon className="text-ink-faint">{carPath}</SeoIcon>
        </p>

        <h3 className={h3Class}>
          <SeoIcon className="mt-1 text-accent">{searchPath}</SeoIcon>
          <span>¿Qué puedes hacer en nuestra web?</span>
        </h3>
        <ul className="mt-4 space-y-2.5">
          <li className="flex items-start gap-2.5 text-[0.95rem] leading-7 text-ink-soft">
            <SeoIcon className="mt-1.5 text-ink-faint">{checkPath}</SeoIcon> Comparar precios de
            gasolina y diésel por municipio.
          </li>
          <li className="flex items-start gap-2.5 text-[0.95rem] leading-7 text-ink-soft">
            <SeoIcon className="mt-1.5 text-ink-faint">{checkPath}</SeoIcon> Ver ubicaciones y
            horarios de cada gasolinera.
          </li>
          <li className="flex items-start gap-2.5 text-[0.95rem] leading-7 text-ink-soft">
            <SeoIcon className="mt-1.5 text-ink-faint">{checkPath}</SeoIcon> Encontrar las
            mejores ofertas en tu ruta.
          </li>
        </ul>

        <h3 className={h3Class}>
          <SeoIcon className="mt-1 text-accent">{thumbTackPath}</SeoIcon>
          <span>Datos actualizados a diario</span>
        </h3>
        <p className={paragraphClass}>
          Toda la información proviene de{' '}
          <strong className="font-medium text-ink">fuentes oficiales</strong> y
          se actualiza constantemente para que siempre encuentres el mejor
          precio.
        </p>
        <p className={paragraphClass}>
          <SeoIcon className="mr-1.5 text-ink-faint">{bullhornPath}</SeoIcon>
          <strong className="font-medium text-ink">No pagues de más</strong>.
          Encuentra la gasolinera más económica y empieza a ahorrar hoy mismo.
        </p>

        <h3 className={h3Class}>
          <SeoIcon className="mt-1 text-accent">{gasPumpPath}</SeoIcon>
          <span>¿Qué significan los colores de los marcadores en el mapa?</span>
        </h3>
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {legendItems.map((item) => (
            <li
              key={item.color}
              className="rounded-card bg-surface-muted/60 p-3.5 text-sm leading-6 text-ink-soft"
            >
              <span
                className={`mr-2 inline-block h-2.5 w-2.5 rounded-full align-[-0.05em] ${item.dot}`}
                aria-hidden="true"
              />
              <span className={`font-medium ${item.text}`}>{item.label}</span>:{' '}
              {item.description}
            </li>
          ))}
        </ul>
        <p className={paragraphClass}>
          Puedes elegir el tipo de combustible y los colores de los marcadores
          se actualizarán automáticamente para mostrarte dónde repostar más
          barato.
        </p>
      </div>
    </section>
  );
}
