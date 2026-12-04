import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACCESS_COOKIE } from '../auth/cookies';
import { decodeAccessToken } from '../auth/jwt';
import { getLang } from '../i18n/server';
import { backendJson, BackendOptions } from './backend';
import { ApiError } from './errors';

/**
 * For Server Components: calls the API with the logged-in user's token (from the httpOnly
 * cookie) and their language. Middleware has already refreshed an expiring token.
 */
export async function serverApi<T>(path: string, opts: Omit<BackendOptions, 'token' | 'lang'> & { auth?: boolean } = {}): Promise<T> {
  const jar = await cookies();
  const token = opts.auth === false ? undefined : jar.get(ACCESS_COOKIE)?.value;
  try {
    return await backendJson<T>(path, { ...opts, token, lang: await getLang() });
  } catch (err) {
    // Signed out by an admin (suspended, deleted, roles changed): clear the cookies and go to sign-in.
    if (token && err instanceof ApiError && err.status === 401) redirect('/api/auth/ended');
    throw err;
  }
}

/** Current session from the cookie (decoded, not verified — for rendering only). */
export async function getSession() {
  const jar = await cookies();
  const claims = decodeAccessToken(jar.get(ACCESS_COOKIE)?.value);
  return claims ? { userId: claims.sub, roles: claims.roles } : null;
}
