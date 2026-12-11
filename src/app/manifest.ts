import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FutNaldos — Sua Pelada Gamificada',
    short_name: 'FutNaldos',
    description: 'Organize seu futebol semanal com presença, sorteio equilibrado, súmula rápida, cartinhas evolutivas, rankings e votação de Craque & Bagre.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F8FC',
    theme_color: '#58CC02',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
