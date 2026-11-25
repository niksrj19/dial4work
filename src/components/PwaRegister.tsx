'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n/client';

/** Registers the service worker (production only) and shows a small banner when offline. */
export function PwaRegister() {
  const { t } = useT();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
    }
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 bg-stone-900 px-4 py-2 text-center text-sm text-white">
      {t('common.offline')}
    </div>
  );
}
