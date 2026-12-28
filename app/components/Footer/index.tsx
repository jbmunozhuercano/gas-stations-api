import { JSX } from 'react';

const actualYear = new Date().getFullYear();

/**
 * The Footer component displays the footer of the app.
 *
 * @returns {JSX.Element} The Footer component.
 */

export function Footer(): JSX.Element {
  return (
    <footer className="relative z-10 border-t border-line bg-surface px-4 py-5 text-ink-muted sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-center text-center">
        <p className="text-xs leading-5">
          <small>
            &copy; {actualYear} · Precios de combustible y estaciones de
            servicio en España
          </small>
        </p>
      </div>
    </footer>
  );
}
