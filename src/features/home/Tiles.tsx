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
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
      {list.map((s) => (
        <li key={s.id}>
          <Link href={`/search?skillId=${s.id}${where}`} className="flex h-full flex-col items-center gap-2 rounded-2xl border border-line bg-white px-2 py-4 text-center hover:border-brand-600">
            <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
              {s.nameEn.slice(0, 2)}
            </span>
            <span className="text-sm font-semibold">{pick(lang, s)}</span>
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
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex h-[132px] animate-pulse flex-col items-center gap-2 rounded-2xl border border-line bg-white px-2 py-4">
          <span className="h-12 w-12 rounded-full bg-stone-200" />
          <span className="h-3 w-16 rounded bg-stone-200" />
          <span className="h-2.5 w-12 rounded bg-stone-100" />
        </li>
      ))}
    </ul>
  );
}

/** City bar placeholder (same height as the real one). */
export function CityBarSkeleton() {
  return <div className="h-[62px] animate-pulse rounded-2xl border border-line bg-white" aria-busy="true" />;
}
