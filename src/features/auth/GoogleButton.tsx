'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Alert } from '@/components/ui';
import { authApi } from '@/lib/api/client';
import { useT } from '@/lib/i18n/client';

/** Same value as the API's GOOGLE_CLIENT_ID. Empty → the button is not shown. */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleId {
  initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: 'popup'; cancel_on_tap_outside?: boolean }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let scriptPromise: Promise<void> | null = null;
function loadScript() {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('google script'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * "Continue with Google" (Google Identity Services). Google returns a signed ID token,
 * our server verifies it and sets the session cookies; no token is kept in the browser.
 */
export function GoogleButton({ next, divider = true }: { next?: string; /** the "or" line above the button */ divider?: boolean }) {
  const { t, lang } = useT();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID || !box.current) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          ux_mode: 'popup',
          cancel_on_tap_outside: true,
          callback: async ({ credential }) => {
            if (!credential) return setError(t('login.googleFailed'));
            try {
              const res = await authApi<{ redirectTo: string }>('/google', { credential });
              const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
              router.replace(res.redirectTo === '/onboarding/role' ? `/onboarding/role${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ''}` : safeNext ?? res.redirectTo);
              router.refresh();
            } catch (err) {
              setError(err instanceof Error && err.message ? err.message : t('login.googleFailed'));
            }
          },
        });
        window.google.accounts.id.renderButton(box.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          width: Math.min(box.current.offsetWidth || 360, 400),
          locale: lang === 'hi' ? 'hi' : 'en',
        });
      })
      // Google could not load (offline, blocked network): quietly offer only the phone login.
      .catch(() => !cancelled && setUnavailable(true));
    return () => {
      cancelled = true;
    };
  }, [lang, next, router, t]);

  if (!CLIENT_ID) return null;
  if (unavailable) return <Alert>{t('login.googleFailed')}</Alert>;
  return (
    <div className="flex flex-col gap-3">
      {divider && (
        <div className="flex items-center gap-3 text-sm text-muted" aria-hidden>
          <span className="h-px flex-1 bg-line" />
          {t('login.or')}
          <span className="h-px flex-1 bg-line" />
        </div>
      )}
      <div ref={box} className="flex min-h-11 justify-center" />
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
