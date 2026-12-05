import Link from 'next/link';
import { pick } from '@/lib/i18n/pick';

export interface Tile {
  id: number;
  nameEn: string;
  nameHi: string;
}

/** A grid of kinds of work, each linking to search (in the person's city when known). */
export function Tiles({ list, lang, where }: { list: Tile[]; lang: 'hi' | 'en'; where: string }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
      {list.map((s) => (
        <li key={s.id}>
          <Link href={`/search?skillId=${s.id}${where}`} className="flex h-full flex-col items-center gap-2 rounded-[10px] border border-line bg-white px-1.5 py-3 text-center transition-colors hover:border-brand-600 hover:bg-brand-50/40">
            <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-brand-50 text-[15px] font-bold text-brand-600">
              {s.nameEn.slice(0, 2)}
            </span>
            <span className="text-[13px] font-semibold leading-tight">{pick(lang, s)}</span>
            <span className="text-xs text-muted">{lang === 'hi' ? s.nameEn : s.nameHi}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Same shape as Tiles, grey, while they load. */
export function TilesSkeleton({ count = 10 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex h-[112px] animate-pulse flex-col items-center gap-2 rounded-[10px] border border-line bg-white px-2 py-3">
          <span className="h-10 w-10 rounded-[10px] bg-slate-200" />
          <span className="h-3 w-16 rounded bg-slate-200" />
          <span className="h-2.5 w-12 rounded bg-slate-100" />
        </li>
      ))}
    </ul>
  );
}

/** City bar placeholder (same height as the real one). */
export function CityBarSkeleton() {
  return <div className="h-[62px] animate-pulse rounded-xl border border-line bg-white" aria-busy="true" />;
}
