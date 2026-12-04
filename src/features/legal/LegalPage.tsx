import { AppShell } from '@/components/layout/AppShell';
import { getT } from '@/lib/i18n/server';
import { LEGAL, type LegalDoc } from './content';
import { LegalLinks } from './LegalLinks';

/** Renders a policy in the visitor's language. Plain server page: no API calls, nothing personal. */
export async function LegalPage({ doc }: { doc: Record<'hi' | 'en', LegalDoc> }) {
  const { lang, t } = await getT();
  const d = doc[lang];
  return (
    <AppShell back="/" nav={false}>
      <article className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">{d.title}</h1>
        <p className="mt-1 text-sm text-muted">{t('legal.updated', { date: LEGAL.updated[lang] })}</p>
        <p className="mt-4 leading-relaxed">{d.intro}</p>
        {d.sections.map((s) => (
          <section key={s.heading} className="mt-6">
            <h2 className="text-lg font-semibold">{s.heading}</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed">
              {s.paras.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        ))}
        <LegalLinks labels={{ privacy: t('legal.privacy'), terms: t('legal.terms'), deleteAccount: t('legal.deleteAccount') }} />
      </article>
    </AppShell>
  );
}
