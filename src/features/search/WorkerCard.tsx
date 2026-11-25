import Link from 'next/link';
import { Avatar, Stars } from '@/components/ui';
import type { DictKey, Lang } from '@/lib/i18n/dictionaries';
import { pick } from '@/lib/i18n/pick';
import type { SearchItem } from '../types';

/** One worker in the results list. Server-rendered; no phone number here (that needs a reveal). */
export function WorkerCard({ w, href, lang, t }: { w: SearchItem; href: string; lang: Lang; t: (k: DictKey, p?: Record<string, string | number>) => string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-brand-600">
        <Avatar name={w.name} src={w.photoUrl} size={56} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold">{w.name}</p>
          <p className="text-sm text-stone-700">
            <Stars value={w.avgRating} /> <span className="text-muted">({w.reviewCount}) · {t('search.jobs', { n: w.verifiedJobs })}</span>
          </p>
          <p className="truncate text-xs text-muted">
            {pick(lang, w, 'area')}
            {w.distanceKm !== null && ` · ${w.distanceKm} ${t('common.km')}`}
            {w.experienceBand && ` · ${t(`exp.${w.experienceBand}` as DictKey)}`}
          </p>
        </div>
        <span className="shrink-0 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white">{t('worker.showNumber')}</span>
      </Link>
    </li>
  );
}
