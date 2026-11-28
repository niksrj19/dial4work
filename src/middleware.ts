import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE, writeSessionCookies } from './lib/auth/cookies';
import { decodeAccessToken, isExpiring } from './lib/auth/jwt';
import { authorize } from './lib/rbac';

const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, '');
const ACCESS_TTL = Number(process.env.ACCESS_TOKEN_TTL_MIN ?? 15) * 60;
const REFRESH_TTL = Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 90) * 86_400;

/**
 * Runs before every page:
 *  1. Refreshes an expired/expiring access token (so Server Components always get a valid one).
 *  2. Applies the route rules in lib/rbac.ts (login required, role required).
 *  3. Gives each browser a stable device id cookie (fraud signals on the API).
 */
export async function middleware(req: NextRequest) {
  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  let claims = decodeAccessToken(accessToken);
  let rotated: { accessToken: string; refreshToken: string } | null = null;

  if ((!claims || isExpiring(claims)) && refreshToken) {
    rotated = await refresh(refreshToken, req);
    if (rotated) {
      accessToken = rotated.accessToken;
      claims = decodeAccessToken(accessToken);
    } else {
      claims = null;
    }
  }

  const decision = authorize(req.nextUrl.pathname, claims ? { roles: claims.roles } : null);

  let res: NextResponse;
  if (decision.type === 'redirect') {
    res = NextResponse.redirect(new URL(decision.to, req.url));
  } else if (rotated) {
    // Let this same request's Server Components see the NEW token.
    const headers = new Headers(req.headers);
    const others = req.cookies.getAll().filter((c) => c.name !== ACCESS_COOKIE && c.name !== REFRESH_COOKIE);
    headers.set(
      'cookie',
      [...others.map((c) => `${c.name}=${c.value}`), `${ACCESS_COOKIE}=${rotated.accessToken}`, `${REFRESH_COOKIE}=${rotated.refreshToken}`].join('; '),
    );
    res = NextResponse.next({ request: { headers } });
  } else {
    res = NextResponse.next();
  }

  const secure = process.env.NODE_ENV === 'production';
  if (rotated) writeSessionCookies(res.cookies, rotated, { secure, accessTtlSec: ACCESS_TTL, refreshTtlSec: REFRESH_TTL });
  else if (refreshToken && !claims) {
    res.cookies.delete(ACCESS_COOKIE);
    res.cookies.delete(REFRESH_COOKIE);
  }
  if (!req.cookies.get('sm_device')) {
    res.cookies.set('sm_device', crypto.randomUUID(), { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 5 * 365 * 86_400 });
  }
  return res;
}

async function refresh(refreshToken: string, req: NextRequest) {
  const ip = req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ua = req.headers.get('user-agent');
  const secret = process.env.INTERNAL_API_SECRET ?? '';
  try {
    const res = await fetch(`${BACKEND_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(ip && secret && { 'X-Client-IP': ip, 'X-Internal-Secret': secret }), ...(ua && { 'User-Agent': ua.slice(0, 300) }) },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return ((await res.json()) as { tokens: { accessToken: string; refreshToken: string } }).tokens;
  } catch {
    return null;
  }
}

export const config = {
  // Pages only: skip API routes, Next internals, static files and the service worker.
  matcher: ['/((?!api|_next/static|_next/image|icons|sw.js|manifest.webmanifest|favicon.ico|offline).*)'],
};
