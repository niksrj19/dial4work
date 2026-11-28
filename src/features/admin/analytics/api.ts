/** Shapes of the admin analytics API. The page loads them in the browser (AnalyticsAdmin). */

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

/** GET /admin/analytics/dashboard — every section in one response (cached 5 min by the API). */
export interface Dashboard {
  summary: Summary;
  trend: TrendDay[];
  skills: SkillRow[];
  categories: CategoryRow[];
  workers: TopWorker[];
  cities: CityRow[];
  areas: AreaRow[];
  demand: DemandGap[];
  terms: Term[];
  hours: Hour[];
  funnel: Funnel['steps'];
  /** When the API computed these numbers. */
  cachedAt: string;
}
