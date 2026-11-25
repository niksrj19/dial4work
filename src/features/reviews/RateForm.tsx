'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Alert, Button, Chip, Textarea, cx } from '@/components/ui';
import { api } from '@/lib/api/client';
import { useAction } from '@/lib/hooks/useAction';
import { useT } from '@/lib/i18n/client';
import type { DictKey } from '@/lib/i18n/dictionaries';

const GOOD = ['on_time', 'good_work', 'fair_price', 'polite', 'clean_work'];
const BAD = ['late', 'overcharged', 'rude'];

/** Big stars, tap-to-pick tags, optional comment. Mostly tapping, little typing. */
export function RateForm({ leadId }: { leadId: string }) {
  const { t } = useT();
  const router = useRouter();
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const toggle = (tag: string) => setTags((cur) => (cur.includes(tag) ? cur.filter((x) => x !== tag) : [...cur, tag].slice(0, 6)));

  const submit = useAction(async () => {
    await api(`/leads/${leadId}/review`, { method: 'POST', body: { stars, tags, ...(comment.trim() && { comment: comment.trim() }) } });
    router.replace('/contacts');
    router.refresh();
  });

  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); submit.run(); }}>
      <div role="radiogroup" aria-label="Stars" className="flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={stars === n}
            aria-label={`${n}`}
            onClick={() => setStars(n)}
            className={cx('h-14 w-14 text-4xl leading-none', n <= stars ? 'text-amber-500' : 'text-stone-300')}
          >
            ★
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(stars >= 4 || stars === 0 ? GOOD : [...BAD, ...GOOD]).map((tag) => (
          <Chip key={tag} active={tags.includes(tag)} onClick={() => toggle(tag)}>
            {t(`tag.${tag}` as DictKey)}
          </Chip>
        ))}
      </div>
      <label className="flex flex-col gap-2 text-sm font-semibold">
        {t('rate.comment')}
        <Textarea rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      {submit.error && <Alert>{submit.error}</Alert>}
      <Button type="submit" size="lg" full disabled={stars === 0 || submit.pending}>
        {t('rate.submit')}
      </Button>
    </form>
  );
}
