import type { Metadata, Viewport } from 'next';
import { MODO_PREVIA } from '@/lib/config';
import './globals.css';

export const metadata: Metadata = {
  title: 'Neste Natal, seu carro pode quitar o próprio financiamento · Grupo FLEX',
  description:
    'Você vende o carro, a FLEX negocia a quitação com desconto e traz o comprador. O banco recebe primeiro e o que sobrar é seu. Campanha de Natal até 31/12.',
  // prévia para revisão: fora dos buscadores (ver MODO_PREVIA em lib/config.ts)
  robots: MODO_PREVIA ? { index: false, follow: false } : undefined,
  openGraph: {
    title: 'Neste Natal, seu carro pode quitar o próprio financiamento',
    description: 'O banco recebe primeiro. O que sobrar é seu. Simule em um minuto.',
  },
  icons: { icon: { url: '/img/favicon.svg', type: 'image/svg+xml' } },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#07051F',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        {/* caminho relativo, como no protótipo (o domínio final ainda não está definido) */}
        <meta property="og:image" content="/video/filme-poster.jpg" />
        <link rel="preload" href="/fonts/poppins-800.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/poppins-600.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
