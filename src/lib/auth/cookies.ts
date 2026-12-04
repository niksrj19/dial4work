/**
 * Session cookies. Both are httpOnly: page JavaScript can never read the tokens, so an
 * XSS bug cannot steal them. SameSite=Lax + the BFF origin check block CSRF.
 * Shared by middleware (Edge) and route handlers (Node) — no Node-only imports here.
 */
export const ACCESS_COOKIE = 'sm_at';
export const REFRESH_COOKIE = 'sm_rt';
export const LANG_COOKIE = 'lang';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface CookieWriter {
  set(name: string, value: string, options: Record<string, unknown>): unknown;
  delete(name: string): unknown;
}

const base = (secure: boolean) => ({ httpOnly: true, secure, sameSite: 'lax' as const, path: '/' });

export function writeSessionCookies(cookies: CookieWriter, tokens: TokenPair, opts: { secure: boolean; accessTtlSec: number; refreshTtlSec: number }) {
  cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...base(opts.secure), maxAge: opts.accessTtlSec });
  cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...base(opts.secure), maxAge: opts.refreshTtlSec });
}

/** Set by the BFF when it had to clear the login cookies; the browser then opens the sign-in page. */
export const SESSION_ENDED_HEADER = 'x-session-ended';

export function clearSessionCookies(cookies: CookieWriter) {
  cookies.delete(ACCESS_COOKIE);
  cookies.delete(REFRESH_COOKIE);
}
