import type { MetadataRoute } from 'next';

/** Web app manifest: makes the site installable ("Add to Home screen") like a native app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KaamWala — कामवाला',
    short_name: 'KaamWala',
    description: 'अपने पास के भरोसेमंद कारीगर खोजें · Find trusted local workers',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#f7f5f0',
    theme_color: '#c2410c',
    lang: 'hi',
    categories: ['business', 'lifestyle', 'utilities'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'मेरे संपर्क / My contacts', url: '/contacts', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'कारीगर होम / Worker home', url: '/worker', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
