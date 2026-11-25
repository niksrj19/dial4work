import 'server-only';
import { serverApi } from '@/lib/api/server';

/** Admin analytics are personal-ish and change every few minutes: never cached by Next. */
const get = <T,>(path: string, qs: string) => serverApi<T>(`/admin/analytics/${path}${qs}`, { cache: 'no-store' });

export interface Range {
  from: string;
  to: string;
  days: number;
}
export interface Totals {
  searches: number;
  zeroResults: number;
  profileViews: number;
  reveals: number;
  callTaps: number;
  hires: number;
  reviews: number;
  signups: number;
  newWorkers: number;
  activeCustomers: number;
  zeroResultRate: number | null;
  hireRate: number | null;
}
export interface Summary extends Range {
  updatedAt: string;
  current: Totals;
  previous: Totals;
  supply: { listed: number; available: number; noCallsInPeriod: number };
}
export interface TrendDay {
  date: string;
  searches: number;
  reveals: number;
  hires: number;
  signups: number;
}
export interface SkillRow {
  skillId: number;
  nameEn: string;
  nameHi: string;
  categoryEn: string;
  categoryHi: string;
  searches: number;
  zeroResults: number;
  reveals: number;
  hires: number;
  workers: number;
  zeroResultRate: number | null;
  demandPerWorker: number;
}
export interface CategoryRow {
  categoryId: number;
  nameEn: string;
  nameHi: string;
  searches: number;
  reveals: number;
  share: number | null;
}
export interface TopWorker {
  workerId: string;
  name: string | null;
  phone: string | null;
  areaEn: string | null;
  areaHi: string | null;
  cityEn: string | null;
  cityHi: string | null;
  skillsEn: string | null;
  skillsHi: string | null;
  impressions: number;
  profileViews: number;
  reveals: number;
  hires: number;
  rating: number | null;
  reviewCount: number | null;
  viewToCallRate: number | null;
}
export interface CityRow {
  cityId: number;
  nameEn: string;
  nameHi: string;
  stateEn: string;
  stateHi: string;
  searches: number;
  reveals: number;
  hires: number;
  workers: number;
  zeroResultRate: number | null;
  demandPerWorker: number;
}
export interface AreaRow {
  areaId: number;
  nameEn: string;
  nameHi: string;
  cityEn: string;
  cityHi: string;
  searches: number;
  reveals: number;
  hires: number;
  workers: number;
  topSkillEn: string | null;
  topSkillHi: string | null;
}
export interface DemandGap {
  areaId: number;
  areaEn: string;
  areaHi: string;
  cityEn: string;
  cityHi: string;
  skillId: number;
  skillEn: string;
  skillHi: string;
  searches: number;
  workersListed: number;
  reveals: number;
  gapScore: number;
}
export interface Term {
  term: string;
  count: number;
  zeroResults: number;
}
export interface Hour {
  hour: number;
  searches: number;
  reveals: number;
}
export interface Funnel {
  steps: { name: string; count: number; conversionFromPrevious: number | null }[];
}

/** Everything the dashboard needs, fetched in parallel. */
export async function getDashboard(f: { from: string; to: string; cityId?: number }) {
  const p = new URLSearchParams({ from: f.from, to: f.to });
  if (f.cityId) p.set('cityId', String(f.cityId));
  const qs = `?${p}`;
  const all = `?${new URLSearchParams({ from: f.from, to: f.to })}`; // city list ignores the city filter
  const [summary, trend, skills, workers, cities, areas, demand, terms, hours, funnel] = await Promise.all([
    get<Summary>('summary', qs),
    get<Range & { items: TrendDay[] }>('trend', qs),
    get<Range & { items: SkillRow[]; categories: CategoryRow[] }>('skills', qs),
    get<Range & { items: TopWorker[] }>('top-workers', `${qs}&limit=10`),
    get<Range & { items: CityRow[] }>('cities', all),
    get<Range & { items: AreaRow[] }>('areas', qs),
    get<{ items: DemandGap[] }>('area-demand', qs),
    get<{ items: Term[] }>('search-terms', `${qs}&zeroOnly=true`),
    get<Range & { items: Hour[] }>('peak-hours', qs),
    get<Funnel>('funnel', qs),
  ]);
  return { summary, trend: trend.items, skills: skills.items, categories: skills.categories, workers: workers.items, cities: cities.items, areas: areas.items, demand: demand.items, terms: terms.items, hours: hours.items, funnel: funnel.steps };
}
export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
