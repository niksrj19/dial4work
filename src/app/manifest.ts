import type { MetadataRoute } from 'next';

/** Web app manifest: makes the site installable ("Add to Home screen") like a native app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'dial4work',
    short_name: 'dial4work',
    description: 'अपने पास के भरोसेमंद कारीगर खोजें · Find trusted local workers',
    // Fixed app identity. Same value as the original start_url, so phones that already installed the app see it as the same app.
    id: '/?source=pwa',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['standalone'],
    dir: 'ltr',
    // Opening a dial4work link reuses the open app window instead of starting a second copy.
    launch_handler: { client_mode: ['navigate-existing', 'auto'] },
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
    // Shown in Chrome's "Install app" dialog. Phone screenshots, 1080x2400 PNG; change sizes if yours differ.
    screenshots: [
      { src: '/screenshots/home.png', sizes: '1080x2400', type: 'image/png', form_factor: 'narrow', label: 'Find workers near you' },
      { src: '/screenshots/search.png', sizes: '1080x2400', type: 'image/png', form_factor: 'narrow', label: 'Browse workers by skill and area' },
      { src: '/screenshots/worker-profile.png', sizes: '1080x2400', type: 'image/png', form_factor: 'narrow', label: 'See ratings and call directly' },
      { src: '/screenshots/worker-home.png', sizes: '1080x2400', type: 'image/png', form_factor: 'narrow', label: 'Workers manage their profile' },
    ],
    shortcuts: [
      { name: 'मेरे संपर्क / My contacts', url: '/contacts', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'कारीगर होम / Worker home', url: '/worker', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
