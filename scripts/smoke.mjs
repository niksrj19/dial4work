/**
 * End-to-end smoke test THROUGH THE WEB APP (cookies + BFF + middleware), not the API directly.
 * Needs the API (OTP_CHANNEL=console, dev mode) and this app running.
 *   WEB=http://localhost:3001 node scripts/smoke.mjs
 * Never point this at production.
 */
const WEB = process.env.WEB ?? 'http://localhost:3001';
const ADMIN_PHONE = process.env.ADMIN_PHONE ?? '+919999999999';
let failures = 0;

function check(name, ok, extra = '') {
  console.log(`${ok ? '✔' : '✘'} ${name}${extra ? `  — ${extra}` : ''}`);
  if (!ok) failures++;
}

/** A tiny browser: keeps cookies, sends Origin like a real page would. */
function browser() {
  const jar = new Map();
  const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  async function req(path, { method = 'GET', body, redirect = 'manual' } = {}) {
    const res = await fetch(WEB + path, {
      method,
      redirect,
      headers: { cookie: cookieHeader(), origin: WEB, ...(body !== undefined && { 'content-type': 'application/json' }) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair, ...attrs] = c.split(';');
      const [k, ...v] = pair.split('=');
      const value = v.join('=');
      if (!value || attrs.some((a) => /max-age=0/i.test(a))) jar.delete(k.trim());
      else jar.set(k.trim(), value);
    }
    return res;
  }
  const json = async (path, opts) => {
    const res = await req(path, opts);
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    if (!res.ok) throw new Error(`${opts?.method ?? 'GET'} ${path} → ${res.status} ${text.slice(0, 200)}`);
    return data;
  };
  return { req, json, jar };
}

async function login(b, phone) {
  const sent = await b.json('/api/auth/otp/send', { method: 'POST', body: { phone } });
  if (!sent.devCode) throw new Error('No devCode — is the API in dev mode with OTP_CHANNEL=console?');
  return b.json('/api/auth/otp/verify', { method: 'POST', body: { phone, code: sent.devCode } });
}
const randomPhone = () => `+9198${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;

// ---------- 1. Anonymous visitor ----------
const anon = browser();
check('home page renders', (await anon.req('/')).status === 200);
const loc = (await anon.req('/contacts')).headers.get('location') ?? '';
check('private page redirects to login', loc.includes('/login?next=%2Fcontacts'), loc);
check('BFF refuses /auth/* paths', (await anon.req('/api/bff/auth/refresh', { method: 'POST', body: {} })).status === 404);
const loginHtml = await (await anon.req('/login')).text();
check('login screen is Google-only (no phone OTP form)', !/Send OTP|OTP भेजें/.test(loginHtml) || /Developer login|डेवलपर लॉगिन/.test(loginHtml));
const evil = await fetch(`${WEB}/api/auth/otp/send`, { method: 'POST', headers: { origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{}' });
check('cross-site POST is blocked (CSRF)', evil.status === 403);

// ---------- 2. Worker signs up and goes live ----------
const worker = browser();
const wPhone = randomPhone();
const wLogin = await login(worker, wPhone);
check('worker OTP login sets httpOnly cookies', worker.jar.has('sm_at') && worker.jar.has('sm_rt'));
check('new user is sent to choose a role', wLogin.redirectTo === '/onboarding/role', wLogin.redirectTo);
const tokenLeak = JSON.stringify(wLogin).includes('accessToken') || JSON.stringify(wLogin).includes('refreshToken');
check('tokens are NOT in the JSON response', !tokenLeak);

await worker.json('/api/bff/me', { method: 'PATCH', body: { name: 'Smoke Ramesh' } });
await worker.json('/api/bff/me/roles', { method: 'POST', body: { role: 'worker' } });
await worker.json('/api/auth/refresh', { method: 'POST' });
check('worker can open /worker after refresh', (await worker.req('/worker')).status === 200);
check('worker is kept out of /admin', ((await worker.req('/admin')).headers.get('location') ?? '').endsWith('/worker'));

const cats = await worker.json('/api/bff/categories');
const skill = cats.flatMap((c) => c.skills ?? [])[0];
const [state] = await worker.json('/api/bff/locations/states');
const [city] = await worker.json(`/api/bff/locations/states/${state.id}/cities`);
const [area] = await worker.json(`/api/bff/locations/cities/${city.id}/areas`);
await worker.json('/api/bff/workers/me/skills', { method: 'PUT', body: { skillIds: [skill.id] } });
await worker.json('/api/bff/workers/me/profile', { method: 'PUT', body: { experienceBand: '5-10', areaId: area.id, travelRadiusKm: 10 } });
const agreement = await worker.json('/api/bff/agreements/current?type=worker_partner');
await worker.json(`/api/bff/agreements/${agreement.id}/accept`, { method: 'POST' });
await worker.json('/api/bff/me/consents', { method: 'PUT', body: { consents: [{ purpose: 'show_phone', granted: true }, { purpose: 'show_photo', granted: false }] } });
const profile = await worker.json('/api/bff/workers/me/profile');
check('worker profile is listed', profile.isListed === true || profile.status === 'listed', JSON.stringify({ isListed: profile.isListed, status: profile.status }));
const workerId = profile.userId;
if (!workerId) throw new Error('profile has no userId');

// ---------- 3. Customer finds and contacts the worker ----------
const customer = browser();
await login(customer, randomPhone());
await customer.json('/api/bff/me', { method: 'PATCH', body: { name: 'Smoke Sunita' } });
await customer.json('/api/bff/me/roles', { method: 'POST', body: { role: 'customer' } });
await customer.json('/api/auth/refresh', { method: 'POST' });
check('customer is kept out of /worker', ((await customer.req('/worker')).headers.get('location') ?? '') !== '' );

let found = false;
for (let i = 0; i < 10 && !found; i++) {
  const r = await customer.json(`/api/bff/search/workers?skillId=${skill.id}&areaId=${area.id}`);
  found = (r.items ?? []).some((w) => [w.id, w.workerId, w.userId].includes(workerId));
  if (!found) await new Promise((r) => setTimeout(r, 500));
}
check('customer finds the new worker in search', found);
check('search page renders (server side)', (await customer.req(`/search?skillId=${skill.id}&areaId=${area.id}`)).status === 200);
check('public profile page renders', (await customer.req(`/workers/${workerId}`)).status === 200);

const reveal = await customer.json(`/api/bff/workers/${workerId}/reveal`, { method: 'POST', body: { skillId: skill.id, areaId: area.id } });
check('reveal returns the worker phone', String(reveal.phone ?? '').endsWith(wPhone.slice(-10)), reveal.phone);
const mine = await customer.json('/api/bff/leads/mine');
const lead = (mine.items ?? mine)[0];
check('lead appears in My contacts', !!lead);
check('contacts page renders', (await customer.req('/contacts')).status === 200);
await customer.json(`/api/bff/leads/${lead.id}/outcome`, { method: 'POST', body: { outcome: 'hired' } });
await worker.json(`/api/bff/leads/${lead.id}/confirm`, { method: 'POST', body: { didJob: true } }).catch((e) => check('worker confirms job', false, e.message));
// Reviews open 24h after contact (anti-fake rule). Dev only: backdate the lead with psql if available.
const { execFileSync } = await import('node:child_process');
try {
  execFileSync('psql', [process.env.SMOKE_DB_URL ?? 'postgres://postgres:postgres@localhost:5432/marketplace', '-qc', `UPDATE contact_leads SET revealed_at = now() - interval '25 hours' WHERE id = '${lead.id.replace(/[^0-9a-f-]/g, '')}'`]);
} catch {
  console.log('  (psql not available — skipping review step)');
}
const review = await customer.json(`/api/bff/leads/${lead.id}/review`, { method: 'POST', body: { stars: 5, tags: [], comment: 'Smoke test – bahut accha kaam' } });
check('customer leaves a review', !!review.id);

// ---------- 3b. Search paging, email, phone-link proxy, Google route ----------
{
  const page1 = await customer.json(`/api/bff/search/workers?skillId=${skill.id}&stateId=${state.id}&limit=2&offset=0`);
  const page2 = await customer.json(`/api/bff/search/workers?skillId=${skill.id}&stateId=${state.id}&limit=2&offset=2`);
  const overlap = page1.items.filter((a) => page2.items.some((b) => b.id === a.id)).length;
  check('"Show more" pages do not repeat workers', page1.total <= 2 || (page2.items.length > 0 && overlap === 0), `total ${page1.total}`);
  const searchHtml = await (await customer.req(`/search?skillId=${skill.id}&stateId=${state.id}&cityId=${city.id}`)).text();
  check('search page shows the "showing X of N" counter', /Showing|दिख रहे हैं/.test(searchHtml));

  const me = await customer.json('/api/bff/me', { method: 'PATCH', body: { email: `smoke${Date.now()}@example.com` } });
  check('customer can save an email for rating emails', /@example\.com$/.test(me.email ?? ''));

  check('proxy still refuses /auth/refresh', (await customer.req('/api/bff/auth/refresh', { method: 'POST', body: {} })).status === 404);
  const link = await customer.req('/api/bff/auth/link/phone/send', { method: 'POST', body: { phone: '12' } });
  check('proxy forwards the phone-link endpoint (bad number → 400 from the API, not 404)', link.status === 400, String(link.status));

  const lv = await customer.req('/api/auth/link-phone/verify', { method: 'POST', body: { phone: '9876500000', code: '000000' } });
  check('one-time phone verify route answers (wrong code → 401, not 404)', lv.status === 401, String(lv.status));
  check('proxy no longer forwards phone verify (it can return tokens)', (await customer.req('/api/bff/auth/link/phone/verify', { method: 'POST', body: {} })).status === 404);

  const g = await anon.req('/api/auth/google', { method: 'POST', body: { credential: 'not-a-real-google-token' } });
  check('Google login route rejects a fake token and sets no session', g.status >= 400 && !anon.jar.has('sm_at'), String(g.status));
}

// ---------- 4. Session handling ----------
const rotatedBefore = customer.jar.get('sm_rt');
customer.jar.delete('sm_at'); // simulate expired access token
check('page still works with only the refresh cookie (middleware refresh)', (await customer.req('/contacts')).status === 200);
check('refresh cookie was rotated', customer.jar.get('sm_rt') !== rotatedBefore);
await customer.json('/api/auth/logout', { method: 'POST' });
check('logout clears cookies', !customer.jar.has('sm_at') && !customer.jar.has('sm_rt'));

// ---------- 5. Admin ----------
const admin = browser();
await login(admin, ADMIN_PHONE);
for (const p of ['/admin', '/admin/users', '/admin/referrals', '/admin/settings', '/admin/moderation']) {
  check(`admin page ${p} renders`, (await admin.req(p)).status === 200);
}
const overview = await admin.json('/api/bff/admin/analytics/overview');
check('admin analytics overview loads', !!overview.totals);

console.log(failures ? `\n${failures} check(s) failed` : '\nAll smoke checks passed');
process.exit(failures ? 1 : 0);
