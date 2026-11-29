'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { AUTH_CHANGED, DATA_CHANGED } from '../api/client';

/**
 * Browser-side data cache (React Query). Personal pages (Account, worker Profile) read through it:
 * a page opened again within 30 minutes shows instantly from memory, and any change the person
 * makes refreshes it. Lives in this tab's memory only — gone on reload or logout.
 */
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 60_000,
            gcTime: 30 * 60_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );
  // Something saved anywhere → personal data refetches when next shown. Login/logout → forget all.
  useEffect(() => {
    const changed = () => void client.invalidateQueries({ queryKey: ['mine'] }, { cancelRefetch: false });
    const auth = () => client.clear();
    window.addEventListener(DATA_CHANGED, changed);
    window.addEventListener(AUTH_CHANGED, auth);
    return () => {
      window.removeEventListener(DATA_CHANGED, changed);
      window.removeEventListener(AUTH_CHANGED, auth);
    };
  }, [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
