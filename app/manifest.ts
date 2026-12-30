import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Precio Gasolineras España',
    short_name: 'Gasolineras',
    description:
      'Consulta los precios de gasolina y diésel en estaciones de servicio de España.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f6f7f6',
    theme_color: '#0f766e',
    lang: 'es',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
