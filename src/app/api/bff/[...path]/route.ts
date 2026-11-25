import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/backend';
import { ACCESS_COOKIE, REFRESH_COOKIE, TokenPair } from '@/lib/auth/cookies';
import { endSession, forbiddenOrigin, isSameOrigin, refreshTokens, setSession } from '@/lib/auth/session.server';

/**
 * Backend-for-frontend proxy: /api/bff/<path> → API /<path>.
 * Adds the access token from the httpOnly cookie, retries once after refreshing on 401,
 * and writes rotated cookies on the response. Auth endpoints are not reachable through it,
 * except linking a phone to a logged-in (e.g. Google) account.
 */
type Ctx = { params: Promise<{ path: string[] }> };

/** The only auth endpoints the proxy forwards: they need the access token but never touch session tokens. */
const ALLOWED_AUTH_PATHS = new Set(['auth/link/phone/send']); // verify goes through /api/auth/link-phone/verify (it can return tokens)

async function handle(req: NextRequest, ctx: Ctx) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const { path } = await ctx.params;
  if (path[0] === 'auth' && !ALLOWED_AUTH_PATHS.has(path.join('/'))) {
    return NextResponse.json({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found' }, { status: 404 });
  }
  const target = `/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;
  const method = req.method as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  const body = method === 'GET' || method === 'DELETE' ? undefined : await req.json().catch(() => undefined);
  const lang = req.cookies.get('lang')?.value;

  let token = req.cookies.get(ACCESS_COOKIE)?.value;
  let rotated: TokenPair | null = null;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  // No access cookie (expired) but a refresh cookie: refresh before calling.
  if (!token && refreshToken) {
    rotated = await refreshTokens(refreshToken);
    token = rotated?.accessToken;
  }

  let res = await backendFetch(target, { method, body, token, lang });
  if (res.status === 401 && refreshToken && !rotated) {
    rotated = await refreshTokens(refreshToken);
    if (rotated) res = await backendFetch(target, { method, body, token: rotated.accessToken, lang });
  }

  const out = new NextResponse(res.status === 204 ? null : res.body, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') ?? 'application/json', 'Cache-Control': 'no-store' },
  });
  if (rotated) setSession(out, rotated);
  else if (res.status === 401 && refreshToken) endSession(out); // session is over
  return out;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
