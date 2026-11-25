import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { getCategories } from '@/features/catalog/api';
import { SearchBox } from '@/features/catalog/SearchBox';
import { getSession } from '@/lib/api/server';
import { getT } from '@/lib/i18n/server';
import { pick } from '@/lib/i18n/pick';

/** Home: search + skill tiles. Catalog data is cached for an hour (see features/catalog/api.ts). */
export default async function HomePage() {
  const [{ t, lang }, categories, session] = await Promise.all([getT(), getCategories(), getSession()]);
  const skills = categories.flatMap((c) => c.skills.map((s) => ({ ...s, icon: c.icon })));

  return (
    <AppShell>
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold leading-snug sm:text-3xl">{t('home.title')}</h1>
        <SearchBox />
      </section>

      <section className="mt-6" aria-labelledby="services">
        <h2 id="services" className="mb-3 text-base font-semibold">
          {t('home.chooseService')}
        </h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {skills.map((s) => (
            <li key={s.id}>
              <Link href={`/search?skillId=${s.id}`} className="flex h-full flex-col items-center gap-2 rounded-2xl border border-line bg-white px-2 py-4 text-center hover:border-brand-600">
                <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                  {s.nameEn.slice(0, 2)}
                </span>
                <span className="text-sm font-semibold">{pick(lang, s)}</span>
                <span className="text-xs text-muted">{lang === 'hi' ? s.nameEn : s.nameHi}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {!session && (
        <section className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-brand-50 p-4">
          <p className="font-semibold text-brand-700">{t('home.forWorkers')}</p>
          <Link href="/login?next=/onboarding/role" className="shrink-0 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white">
            {t('home.joinAsWorker')}
          </Link>
        </section>
      )}
    </AppShell>
  );
}
