'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Button } from '@/components/ui';
import { api, AUTH_CHANGED, authApi } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';

/**
 * "Delete my account" (Play Store requires it in the app). Two steps so nobody deletes by accident:
 * open the panel, tick "I understand", then delete. Afterwards the login cookies are cleared and
 * the person lands on the delete-account page with a confirmation.
 */
export function DeleteAccountButton() {
  const { t } = useT();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);

  const remove = useAction(async () => {
    await api('/me/delete-account', { method: 'POST', body: { confirm: 'DELETE' } });
    await authApi('/logout').catch(() => undefined); // the account is gone: just clear this browser's cookies
    queryClient.clear();
    window.dispatchEvent(new Event(AUTH_CHANGED));
    window.location.replace('/delete-account?done=1');
  });

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mx-auto py-2 text-sm font-semibold text-red-700 underline">
        {t('del.button')}
      </button>
    );
  }
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="font-semibold text-red-800">{t('del.title')}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-900">
        <li>{t('del.removed')}</li>
        <li>{t('del.kept')}</li>
        <li>{t('del.fresh')}</li>
      </ul>
      <label className="mt-3 flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
        <span>{t('del.understand')}</span>
      </label>
      {remove.error && (
        <div className="mt-3">
          <Alert>{remove.error}</Alert>
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <Button disabled={!understood || remove.pending} onClick={() => remove.run()} className="bg-red-700 hover:bg-red-800">
          {t('del.confirm')}
        </Button>
        <Button variant="ghost" onClick={() => { setOpen(false); setUnderstood(false); }}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  );
}
