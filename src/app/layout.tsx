import type { Metadata, Viewport } from 'next';
import { Fredoka, JetBrains_Mono, Nunito } from 'next/font/google';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import { ToastProvider } from '@/components/ui/ToastProvider';
import './globals.css';

const fredoka = Fredoka({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const nunito = Nunito({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800', '900'],
  variable: '--font-body',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'FutNaldos — Sua Pelada Semanal Gamificada',
  description:
    'Organize seu futebol semanal com presença, sorteio equilibrado por OVR, súmula rápida, cartinhas evolutivas, rankings e votação de Craque & Bagre.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'FutNaldos',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#58CC02',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      data-theme="light"
      className={`${fredoka.variable} ${nunito.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
