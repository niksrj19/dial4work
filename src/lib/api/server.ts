import 'server-only';
import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from '../auth/cookies';
import { decodeAccessToken } from '../auth/jwt';
import { getLang } from '../i18n/server';
import { backendJson, BackendOptions } from './backend';

/**
 * For Server Components: calls the API with the logged-in user's token (from the httpOnly
 * cookie) and their language. Middleware has already refreshed an expiring token.
 */
export async function serverApi<T>(path: string, opts: Omit<BackendOptions, 'token' | 'lang'> & { auth?: boolean } = {}): Promise<T> {
  const jar = await cookies();
  const token = opts.auth === false ? undefined : jar.get(ACCESS_COOKIE)?.value;
  return backendJson<T>(path, { ...opts, token, lang: await getLang() });
}

/** Current session from the cookie (decoded, not verified — for rendering only). */
export async function getSession() {
  const jar = await cookies();
  const claims = decodeAccessToken(jar.get(ACCESS_COOKIE)?.value);
  return claims ? { userId: claims.sub, roles: claims.roles } : null;
}
