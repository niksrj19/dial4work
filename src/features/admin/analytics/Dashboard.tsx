import { Badge, Card, cx } from '@/components/ui';
import type { DictKey } from '@/lib/i18n/dictionaries';
import type { Lang } from '@/lib/i18n/dictionaries';
import { pick } from '@/lib/i18n/pick';
import type { Dashboard as Data, Totals } from './api';
import { ColumnChart, Meter } from './charts';

type T = (key: DictKey, params?: Record<string, string | number>) => string;
interface Ctx {
  t: T;
  lang: Lang;
  days: number;
}

const num = (n: number | null | undefined) => (n ?? 0).toLocaleString('en-IN');
const pctText = (n: number | null | undefined) => (n === null || n === undefined ? '—' : `${n}%`);

// ---------------------------------------------------------------- building blocks

function Section({ title, hint, children, className }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cx('flex min-w-0 flex-col gap-3', className)}>
      <div>
        <h2 className="font-semibold">{title}</h2>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </Card>
  );
}

function Empty({ t }: { t: T }) {
  return <p className="py-6 text-center text-sm text-muted">{t('an.noData')}</p>;
}

function Table({ head, children, minWidth = 560 }: { head: React.ReactNode[]; children: React.ReactNode; minWidth?: number }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead className="text-left text-xs text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className={cx('pb-2 font-medium', i > 0 && 'text-right')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
const td = 'border-t border-line py-2 text-right tabular-nums';
const tdFirst = 'border-t border-line py-2 pr-3';

/** KPI tile: value, and change vs the previous period with an arrow + words (never colour alone). */
function Kpi({ label, value, prev, unit = '', lowerIsBetter = false, ctx }: { label: string; value: number | null; prev: number | null; unit?: string; lowerIsBetter?: boolean; ctx: Ctx }) {
  let change: React.ReactNode = <span className="text-muted">—</span>;
  if (value !== null && prev !== null) {
    if (unit === '%') {
      const diff = Math.round((value - prev) * 10) / 10;
      change = diff === 0 ? <span className="text-muted">± 0</span> : <Delta up={diff > 0} good={lowerIsBetter ? diff < 0 : diff > 0} text={`${Math.abs(diff)} pts`} />;
    } else if (prev === 0) {
      change = value > 0 ? <span className="text-muted">{ctx.t('an.new')}</span> : <span className="text-muted">—</span>;
    } else {
      const p = Math.round(((value - prev) / prev) * 100);
      change = p === 0 ? <span className="text-muted">± 0%</span> : <Delta up={p > 0} good={lowerIsBetter ? p < 0 : p > 0} text={`${Math.abs(p)}%`} />;
    }
  }
  return (
    <Card className="flex flex-col gap-1 p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-bold tabular-nums">{value === null ? '—' : `${num(value)}${unit}`}</p>
      <p className="text-xs">{change}</p>
    </Card>
  );
}
function Delta({ up, good, text }: { up: boolean; good: boolean; text: string }) {
  return (
    <span className={good ? 'text-green-700' : 'text-red-700'}>
      {up ? '▲' : '▼'} {text}
    </span>
  );
}

// ---------------------------------------------------------------- dashboard

export function Dashboard({ data, ctx }: { data: Data; ctx: Ctx }) {
  const { t, lang, days } = ctx;
  const { summary } = data;
  const c: Totals = summary.current;
  const p: Totals = summary.previous;
  const isToday = days === 1;

  // "Today" has one day of data: show it hour by hour instead.
  const fmtDay = (x: string) => new Date(`${x}T00:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const trendSearch = isToday ? data.hours.map((h) => ({ x: String(h.hour), label: `${h.hour}:00`, y: h.searches })) : data.trend.map((d) => ({ x: d.date, label: fmtDay(d.date), y: d.searches }));
  const trendCalls = isToday ? data.hours.map((h) => ({ x: String(h.hour), label: `${h.hour}:00`, y: h.reveals })) : data.trend.map((d) => ({ x: d.date, label: fmtDay(d.date), y: d.reveals }));
  const tickEvery = isToday ? 6 : days > 30 ? 14 : days > 7 ? 7 : 1;

  const maxSkill = Math.max(1, ...data.skills.map((s) => s.searches));
  // "Per worker" grows with the period length, so flag relative to the average, not a fixed number.
  const totalSearches = data.skills.reduce((a, s) => a + s.searches, 0);
  const totalWorkers = data.skills.reduce((a, s) => a + s.workers, 0);
  const avgPerWorker = totalSearches / Math.max(totalWorkers, 1);
  const shortOfWorkers = (perWorker: number) => totalSearches > 0 && perWorker >= avgPerWorker * 1.5;
  const maxCat = Math.max(1, ...data.categories.map((x) => x.searches));
  const recruit = data.demand.filter((d) => d.searches >= 2 && (d.workersListed === 0 || d.gapScore >= 3)).slice(0, 10);
  const maxArea = Math.max(1, ...data.areas.map((a) => a.searches));
  const busiest = [...data.hours].sort((a, b) => b.searches - a.searches).filter((h) => h.searches > 0).slice(0, 3).map((h) => `${h.hour}:00`).join(', ');
  const funnelLabel: Record<string, DictKey> = { search: 'an.searches', profile_view: 'an.views', reveal: 'an.calls', call_tap: 'an.callTaps', hired: 'an.hires', review: 'an.reviews' };
  const maxFunnel = Math.max(1, ...data.funnel.map((s) => s.count));

  return (
    <div className="flex flex-col gap-4">
      {/* ------------------------------------------------ headline numbers */}
      <p className="text-xs text-muted">{t('an.vsPrev', { n: days })}</p>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi ctx={ctx} label={t('an.searches')} value={c.searches} prev={p.searches} />
        <Kpi ctx={ctx} label={t('an.calls')} value={c.reveals} prev={p.reveals} />
        <Kpi ctx={ctx} label={t('an.hires')} value={c.hires} prev={p.hires} />
        <Kpi ctx={ctx} label={t('an.unmet')} value={c.zeroResultRate} prev={p.zeroResultRate} unit="%" lowerIsBetter />
        <Kpi ctx={ctx} label={t('an.activeCustomers')} value={c.activeCustomers} prev={p.activeCustomers} />
        <Kpi ctx={ctx} label={t('an.hireRate')} value={c.hireRate} prev={p.hireRate} unit="%" />
        <Kpi ctx={ctx} label={t('an.newWorkers')} value={c.newWorkers} prev={p.newWorkers} />
        <Kpi ctx={ctx} label={t('an.signups')} value={c.signups} prev={p.signups} />
      </div>

      {/* ------------------------------------------------ trend: two charts, one measure each */}
      <div className="grid gap-4 md:grid-cols-2">
        <Section title={isToday ? `${t('an.searches')} · ${t('an.today')}` : t('an.searchesPerDay')}>
          <ColumnChart data={trendSearch} label={t('an.searchesPerDay')} tickEvery={tickEvery} />
        </Section>
        <Section title={isToday ? `${t('an.calls')} · ${t('an.today')}` : t('an.callsPerDay')}>
          <ColumnChart data={trendCalls} color="var(--color-series-calls)" label={t('an.callsPerDay')} tickEvery={tickEvery} />
        </Section>
      </div>

      {/* ------------------------------------------------ demand by work + category share */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Section title={t('an.demand')} hint={t('an.demandHint')} className="lg:col-span-2">
          {data.skills.every((s) => s.searches === 0) ? (
            <Empty t={t} />
          ) : (
            <Table head={[t('an.work'), t('an.searches'), t('an.noResult'), t('an.calls'), t('an.hires'), t('an.workers'), t('an.perWorker')]} minWidth={620}>
              {data.skills.map((s) => (
                <tr key={s.skillId}>
                  <td className={tdFirst}>
                    <span className="font-medium">{pick(lang, s)}</span>
                    <span className="block text-xs text-muted">{pick(lang, { nameEn: s.categoryEn, nameHi: s.categoryHi })}</span>
                  </td>
                  <td className={td}>
                    <span className="flex items-center justify-end gap-2">
                      <span className="hidden w-20 sm:block"><Meter value={s.searches} max={maxSkill} /></span>
                      {num(s.searches)}
                    </span>
                  </td>
                  <td className={td}>{pctText(s.zeroResultRate)}</td>
                  <td className={td}>{num(s.reveals)}</td>
                  <td className={td}>{num(s.hires)}</td>
                  <td className={td}>{num(s.workers)}</td>
                  <td className={td}>
                    {s.workers === 0 && s.searches > 0 ? <Badge tone="warning">⚠ {t('an.critical')}</Badge> : shortOfWorkers(s.demandPerWorker) ? <Badge tone="warning">▲ {s.demandPerWorker}</Badge> : s.demandPerWorker}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section title={t('an.categoryShare')}>
          {data.categories.every((x) => x.searches === 0) ? (
            <Empty t={t} />
          ) : (
            <ul className="flex flex-col gap-3">
              {data.categories.map((x) => (
                <li key={x.categoryId} className="flex flex-col gap-1 text-sm">
                  <span className="flex justify-between">
                    <span className="font-medium">{pick(lang, x)}</span>
                    <span className="tabular-nums text-muted">{num(x.searches)} · {pctText(x.share)}</span>
                  </span>
                  <Meter value={x.searches} max={maxCat} />
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {/* ------------------------------------------------ recruit here + unmet search words */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Section title={t('an.recruit')} hint={t('an.recruitHint')} className="lg:col-span-2">
          {recruit.length === 0 ? (
            <Empty t={t} />
          ) : (
            <Table head={[t('an.area'), t('an.work'), t('an.searches'), t('an.workers'), t('an.calls'), t('an.status')]}>
              {recruit.map((d) => (
                <tr key={`${d.areaId}-${d.skillId}`}>
                  <td className={tdFirst}>
                    <span className="font-medium">{pick(lang, { nameEn: d.areaEn, nameHi: d.areaHi })}</span>
                    <span className="block text-xs text-muted">{pick(lang, { nameEn: d.cityEn, nameHi: d.cityHi })}</span>
                  </td>
                  <td className={cx(td, 'text-left')}>{pick(lang, { nameEn: d.skillEn, nameHi: d.skillHi })}</td>
                  <td className={td}>{num(d.searches)}</td>
                  <td className={td}>{num(d.workersListed)}</td>
                  <td className={td}>{num(d.reveals)}</td>
                  <td className={td}>
                    {d.workersListed === 0 ? <Badge tone="warning">⚠ {t('an.critical')}</Badge> : <Badge tone="brand">▲ {t('an.high')} · {d.gapScore}</Badge>}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section title={t('an.unmetTerms')} hint={t('an.unmetTermsHint')}>
          {data.terms.length === 0 ? (
            <Empty t={t} />
          ) : (
            <ul className="flex flex-col">
              {data.terms.slice(0, 12).map((x) => (
                <li key={x.term} className="flex justify-between border-t border-line py-1.5 text-sm first:border-t-0">
                  <span className="font-medium">&ldquo;{x.term}&rdquo;</span>
                  <span className="tabular-nums text-muted">
                    {num(x.zeroResults)} / {num(x.count)} {t('an.noResult').toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {/* ------------------------------------------------ top workers */}
      <Section title={t('an.topWorkers')}>
        {data.workers.length === 0 ? (
          <Empty t={t} />
        ) : (
          <Table head={[t('an.workers'), t('an.phone'), t('an.shownIn'), t('an.views'), t('an.calls'), t('an.hires'), t('an.viewToCall'), t('an.rating')]} minWidth={760}>
            {data.workers.map((w, i) => (
              <tr key={w.workerId}>
                <td className={tdFirst}>
                  <a href={`/workers/${w.workerId}`} className="font-medium underline-offset-2 hover:underline">
                    {i + 1}. {w.name ?? '—'}
                  </a>
                  <span className="block text-xs text-muted">
                    {pick(lang, { nameEn: w.skillsEn ?? '', nameHi: w.skillsHi ?? '' })} · {pick(lang, { nameEn: w.areaEn ?? '', nameHi: w.areaHi ?? '' })}, {pick(lang, { nameEn: w.cityEn ?? '', nameHi: w.cityHi ?? '' })}
                  </span>
                </td>
                <td className={cx(td, 'whitespace-nowrap')}>{w.phone}</td>
                <td className={td}>{num(w.impressions)}</td>
                <td className={td}>{num(w.profileViews)}</td>
                <td className={cx(td, 'font-semibold')}>{num(w.reveals)}</td>
                <td className={td}>{num(w.hires)}</td>
                <td className={td}>{pctText(w.viewToCallRate)}</td>
                <td className={td}>{w.rating ? `★ ${w.rating.toFixed(1)} (${w.reviewCount})` : '—'}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      {/* ------------------------------------------------ areas + cities */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t('an.areas')}>
          {data.areas.length === 0 ? (
            <Empty t={t} />
          ) : (
            <Table head={[t('an.area'), t('an.searches'), t('an.calls'), t('an.workers'), t('an.topWork')]} minWidth={480}>
              {data.areas.slice(0, 12).map((a) => (
                <tr key={a.areaId}>
                  <td className={tdFirst}>
                    <span className="font-medium">{pick(lang, a)}</span>
                    <span className="block text-xs text-muted">{pick(lang, { nameEn: a.cityEn, nameHi: a.cityHi })}</span>
                  </td>
                  <td className={td}>
                    <span className="flex items-center justify-end gap-2">
                      <span className="hidden w-14 sm:block"><Meter value={a.searches} max={maxArea} /></span>
                      {num(a.searches)}
                    </span>
                  </td>
                  <td className={td}>{num(a.reveals)}</td>
                  <td className={td}>{num(a.workers)}</td>
                  <td className={td}>{a.topSkillEn ? pick(lang, { nameEn: a.topSkillEn, nameHi: a.topSkillHi ?? a.topSkillEn }) : '—'}</td>
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section title={t('an.cities')}>
          {data.cities.length === 0 ? (
            <Empty t={t} />
          ) : (
            <Table head={[t('an.city'), t('an.searches'), t('an.noResult'), t('an.calls'), t('an.workers'), t('an.perWorker')]} minWidth={480}>
              {data.cities.map((x) => (
                <tr key={x.cityId}>
                  <td className={tdFirst}>
                    <span className="font-medium">{pick(lang, x)}</span>
                    <span className="block text-xs text-muted">{pick(lang, { nameEn: x.stateEn, nameHi: x.stateHi })}</span>
                  </td>
                  <td className={td}>{num(x.searches)}</td>
                  <td className={td}>{(x.zeroResultRate ?? 0) >= 50 ? <Badge tone="warning">⚠ {pctText(x.zeroResultRate)}</Badge> : pctText(x.zeroResultRate)}</td>
                  <td className={td}>{num(x.reveals)}</td>
                  <td className={td}>{num(x.workers)}</td>
                  <td className={td}>{x.demandPerWorker}</td>
                </tr>
              ))}
            </Table>
          )}
        </Section>
      </div>

      {/* ------------------------------------------------ hours, supply, journey */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Section title={t('an.peakHours')} hint={busiest ? t('an.peakHint', { hours: busiest }) : undefined}>
          <ColumnChart data={data.hours.map((h) => ({ x: String(h.hour), label: `${h.hour}:00`, y: h.searches }))} label={t('an.peakHours')} tickEvery={6} height={100} />
        </Section>

        <Section title={t('an.supply')}>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              [summary.supply.listed, t('an.listed')],
              [summary.supply.available, t('an.availableNow')],
              [summary.supply.noCallsInPeriod, t('an.noCalls')],
            ].map(([v, label]) => (
              <div key={String(label)} className="rounded-xl bg-stone-50 p-3">
                <dd className="text-2xl font-bold tabular-nums">{num(v as number)}</dd>
                <dt className="text-xs text-muted">{label}</dt>
              </div>
            ))}
          </dl>
        </Section>

        <Section title={t('admin.funnel')}>
          <ol className="flex flex-col gap-2">
            {data.funnel.map((s) => (
              <li key={s.name} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm">
                <span>{t(funnelLabel[s.name] ?? 'an.searches')}</span>
                <span className="tabular-nums font-semibold">
                  {num(s.count)}
                  {s.conversionFromPrevious !== null && <span className="ml-1 text-xs font-normal text-muted">({s.conversionFromPrevious}%)</span>}
                </span>
                <span className="col-span-2"><Meter value={s.count} max={maxFunnel} /></span>
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </div>
  );
}
