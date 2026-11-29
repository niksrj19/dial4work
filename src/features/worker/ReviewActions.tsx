'use client';

import { useState } from 'react';
import { Alert, Button, Textarea } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useRefreshMine } from '@/lib/query/mine';
import { useT } from '@/lib/i18n/client';

/** Reply once, or report a review to the moderation team. Reviews can never be deleted by the worker. */
export function ReviewActions({ reviewId, hasReply }: { reviewId: string; hasReply: boolean }) {
  const { t } = useT();
  const refresh = useRefreshMine();
  const [mode, setMode] = useState<'idle' | 'reply' | 'report' | 'reported'>('idle');
  const [text, setText] = useState('');

  const send = useAction(async () => {
    if (mode === 'reply') {
      await api(`/reviews/${reviewId}/reply`, { method: 'POST', body: { text: text.trim() } });
      refresh();
      setMode('idle');
    } else {
      await api(`/reviews/${reviewId}/report`, { method: 'POST', body: { reason: text.trim() } });
      setMode('reported');
    }
    setText('');
  });

  if (mode === 'reported') return <Alert tone="success">{t('reviews.reported')}</Alert>;
  if (mode === 'idle') {
    return (
      <div className="flex gap-2">
        {!hasReply && <Button variant="secondary" onClick={() => setMode('reply')}>{t('reviews.reply')}</Button>}
        <Button variant="ghost" onClick={() => setMode('report')}>{t('reviews.report')}</Button>
      </div>
    );
  }
  return (
    <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); send.run(); }}>
      <Textarea rows={2} maxLength={mode === 'reply' ? 1000 : 500} value={text} onChange={(e) => setText(e.target.value)} placeholder={mode === 'reply' ? t('reviews.replyPlaceholder') : t('reviews.reportReason')} />
      {send.error && <Alert>{send.error}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" disabled={text.trim().length < (mode === 'reply' ? 2 : 5) || send.pending}>{mode === 'reply' ? t('reviews.reply') : t('reviews.report')}</Button>
        <Button type="button" variant="ghost" onClick={() => setMode('idle')}>{t('common.cancel')}</Button>
      </div>
    </form>
  );
}
