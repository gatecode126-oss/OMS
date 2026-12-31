import { Instrument_Sans, Caveat } from 'next/font/google';
import '@/styles/index.css';
import '@/styles/theme.css';
import ClientRoot from './client-root';

// Self-hosted at build time (no render-blocking request to Google Fonts at runtime)
const appFont = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-app',
  display: 'swap'
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-caveat',
  display: 'swap'
});

export const metadata = {
  title: 'Gatecode OMS - Workforce Management Dashboard',
  icons: { icon: { url: '/react.svg', type: 'image/svg+xml' } }
};

export const viewport = {
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${appFont.variable} ${caveat.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ClientRoot>{children}</ClientRoot>
      </body>
    </html>
  );
}
