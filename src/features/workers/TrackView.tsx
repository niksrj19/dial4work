'use client';

import { useEffect } from 'react';
import { api } from '@/lib/api/client';

/** Records one "profile viewed" analytics event when the page opens. */
export function TrackView({ workerId, skillId }: { workerId: string; skillId?: number }) {
  useEffect(() => {
    void api('/events', { method: 'POST', body: { events: [{ name: 'worker_profile_viewed', workerId, ...(skillId ? { skillId } : {}) }] } }).catch(() => undefined);
  }, [workerId, skillId]);
  return null;
}
