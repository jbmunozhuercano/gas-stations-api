import { JSX, ReactNode } from 'react';
import styles from './Prefooter.module.css';

function SeoIcon({ children }: { children: ReactNode }): JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      color="#f9982f"
      aria-hidden="true"
      focusable="false"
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

/**
 * The SeoText component displays the SEO text for the app.
 *
 * @returns {JSX.Element} The SeoText component.
 */

export function SeoText(): JSX.Element {
  return (
    <section className={styles.preFooter}>
      <div className={styles.seoText__inner}>
        <h2>
          <SeoIcon>{gasPumpPath}</SeoIcon> Precios de Gasolina y Diésel en
          España - Encuentra la Gasolinera Más Barata Cerca de Ti
        </h2>
        <p>
          ¿Buscas <strong>las gasolineras más baratas en España</strong>?
          Consulta en tiempo real el{' '}
          <strong>precio de la gasolina y el diésel</strong> en todas las
          estaciones de servicio del país. Ahorra en cada repostaje con nuestra
          herramienta fácil y rápida. <SeoIcon>{carPath}</SeoIcon>
        </p>

        <h3>
          <SeoIcon>{searchPath}</SeoIcon> ¿Qué puedes hacer en nuestra web?
        </h3>
        <ul>
          <li>
            <SeoIcon>{checkPath}</SeoIcon> Comparar precios de gasolina y
            diésel por municipio.
          </li>
          <li>
            <SeoIcon>{checkPath}</SeoIcon> Ver ubicaciones y horarios de cada
            gasolinera.
          </li>
          <li>
            <SeoIcon>{checkPath}</SeoIcon> Encontrar las mejores ofertas en tu
            ruta.
          </li>
        </ul>

        <h3>
          <SeoIcon>{thumbTackPath}</SeoIcon> Datos actualizados a diario
        </h3>
        <p>
          Toda la información proviene de <strong>fuentes oficiales</strong> y
          se actualiza constantemente para que siempre encuentres el mejor
          precio.
        </p>
        <p>
          <SeoIcon>{bullhornPath}</SeoIcon>
          &nbsp;<strong>No pagues de más</strong>. Encuentra la gasolinera más
          económica y empieza a ahorrar hoy mismo.
        </p>
        <h3>
          <SeoIcon>{gasPumpPath}</SeoIcon> ¿Qué significan los colores de los
          marcadores en el mapa?
        </h3>
        <ul>
          <li>
            <span className={styles['color-green']}>Verde</span>:
            Precio por debajo de la media para el tipo de combustible
            seleccionado.
          </li>
          <li>
            <span className={styles['color-yellow']}>Amarillo</span>:
            Precio igual a la media para el tipo de combustible seleccionado.
          </li>
          <li>
            <span className={styles['color-red']}>Rojo</span>:
            Precio por encima de la media para el tipo de combustible
            seleccionado.
          </li>
          <li>
            <span className={styles['color-grey']}>Gris</span>:
            La gasolinera está cerrada en ese momento.
          </li>
        </ul>
        <p>
          Puedes elegir el tipo de combustible y los colores de los marcadores
          se actualizarán automáticamente para mostrarte dónde repostar más
          barato.
        </p>
      </div>
    </section>
  );
}
