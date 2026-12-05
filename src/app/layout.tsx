import type { Metadata, Viewport } from 'next';
import { PwaRegister } from '@/components/PwaRegister';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { LangProvider } from '@/lib/i18n/client';
import { QueryProvider } from '@/lib/query/QueryProvider';
import { getLang } from '@/lib/i18n/server';
// Fonts bundled from npm and served from our own site: no request to Google, works offline and at build time.
// Each file is split by script (unicode-range), so a phone downloads only the Latin or Devanagari part it needs.
import '@fontsource-variable/inter';
import '@fontsource-variable/noto-sans-devanagari';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'dial4work', template: '%s · dial4work' },
  description: 'Find trusted local workers near you · अपने पास के भरोसेमंद कारीगर खोजें',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'dial4work', statusBarStyle: 'default' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  themeColor: '#c2410c',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang}>
      <body className="min-h-dvh antialiased">
        <LangProvider lang={lang}>
          <QueryProvider>
            <PwaRegister />
            <SiteHeader />
            {children}
          </QueryProvider>
        </LangProvider>
      </body>
    </html>
  );
}
