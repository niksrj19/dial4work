import 'server-only';
import { headers as requestHeaders } from 'next/headers';
import { env } from '../env';
import { ApiError } from './errors';

export interface BackendOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  lang?: string;
  /**
   * Caching for GET requests made on the server:
   *  - 'no-store' (default): personal or fast-changing data
   *  - { revalidate, tags }: public data shared by everyone (catalog, locations...)
   */
  cache?: 'no-store' | { revalidate: number; tags?: string[] };
}

/**
 * The visitor's IP and browser, passed on to the API so its rate limits, OTP abuse checks and
 * session records are per person — not one shared value for all of Vercel.
 * The IP comes from the platform's own headers (Vercel / our proxy set X-Forwarded-For and
 * X-Real-IP from the real connection) and is sent as X-Client-IP together with the shared
 * secret; the API ignores X-Client-IP from anyone who doesn't have the secret.
 */
export function clientHeaders(h: Headers | null | undefined, secret: string = env.internalApiSecret): Record<string, string> {
  if (!h) return {};
  const ip = h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
  const ua = h.get('user-agent') ?? '';
  return {
    ...(ip && secret && { 'X-Client-IP': ip, 'X-Internal-Secret': secret }),
    ...(ua && { 'User-Agent': ua.slice(0, 300) }),
  };
}

async function currentClientHeaders(): Promise<Record<string, string>> {
  try {
    return clientHeaders(await requestHeaders());
  } catch {
    return {}; // outside a request (build time, background revalidation)
  }
}

/** Low-level call from the Next.js server to the NestJS API. Never runs in the browser. */
export async function backendFetch(path: string, opts: BackendOptions = {}): Promise<Response> {
  // Shared cached data (catalog, locations) is not tied to one visitor.
  const perVisitor = (opts.cache ?? 'no-store') === 'no-store' ? await currentClientHeaders() : {};
  const headers: Record<string, string> = { Accept: 'application/json', ...perVisitor };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.lang) headers['x-lang'] = opts.lang;

  const cache = opts.cache ?? 'no-store';
  return fetch(`${env.backendUrl}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    ...(cache === 'no-store' ? { cache: 'no-store' as const } : { next: { revalidate: cache.revalidate, tags: cache.tags } }),
  });
}

export async function backendJson<T>(path: string, opts: BackendOptions = {}): Promise<T> {
  const res = await backendFetch(path, opts);
  if (!res.ok) throw await ApiError.from(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}
