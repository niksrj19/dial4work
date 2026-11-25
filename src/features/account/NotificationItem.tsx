'use client';

import { useState } from 'react';
import { Card, cx } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useT } from '@/lib/i18n/client';
import type { Notification } from '../types';

export function NotificationItem({ n }: { n: Notification }) {
  const { lang } = useT();
  const [read, setRead] = useState(!!n.readAt);
  const title = lang === 'hi' ? n.titleHi : n.titleEn;
  const body = lang === 'hi' ? n.bodyHi : n.bodyEn;
  return (
    <Card
      className={cx('flex cursor-pointer flex-col gap-1', !read && 'border-brand-200 bg-brand-50')}
      onClick={() => {
        if (read) return;
        setRead(true);
        void api(`/me/notifications/${n.id}/read`, { method: 'POST' }).catch(() => setRead(false));
      }}
    >
      <p className={cx(!read && 'font-bold')}>{title}</p>
      {body && <p className="text-sm text-muted">{body}</p>}
      <p className="text-xs text-muted">{new Date(n.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
    </Card>
  );
}
