import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '../api/backend';
import { env } from '../env';
import { clearSessionCookies, TokenPair, writeSessionCookies } from './cookies';

/** Exchanges a refresh token for a new pair. Returns null when the session is over. */
export async function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
  const res = await backendFetch('/auth/refresh', { method: 'POST', body: { refreshToken } });
  if (!res.ok) return null;
  const body = (await res.json()) as { tokens: TokenPair };
  return body.tokens;
}

export function setSession(res: NextResponse, tokens: TokenPair) {
  writeSessionCookies(res.cookies, tokens, { secure: env.isProd, accessTtlSec: env.accessTtlSec, refreshTtlSec: env.refreshTtlSec });
}

export function endSession(res: NextResponse) {
  clearSessionCookies(res.cookies);
}

/**
 * CSRF guard for state-changing requests to our /api routes: the Origin must be this app.
 * Cookies are SameSite=Lax already; this closes the remaining gaps (old browsers, subdomains).
 */
export function isSameOrigin(req: NextRequest): boolean {
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    return host === req.headers.get('host') || origin === env.appOrigin;
  } catch {
    return false;
  }
}

export const forbiddenOrigin = () =>
  NextResponse.json({ statusCode: 403, code: 'FORBIDDEN', message: 'Cross-site request blocked' }, { status: 403 });
