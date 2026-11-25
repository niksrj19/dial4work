'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/client';

export function InviteActions({ shareUrl, shareText }: { shareUrl: string; shareText: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="flex h-14 items-center justify-center rounded-xl bg-green-700 text-[17px] font-bold text-white">
        {t('invite.share')}
      </a>
      <Button
        variant="secondary"
        size="lg"
        full
        onClick={async () => {
          if (navigator.share) await navigator.share({ text: shareText, url: shareUrl }).catch(() => undefined);
          else {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
          }
        }}
      >
        {copied ? t('invite.copied') : t('invite.copy')}
      </Button>
    </div>
  );
}
