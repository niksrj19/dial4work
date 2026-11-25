import 'server-only';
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

/** Low-level call from the Next.js server to the NestJS API. Never runs in the browser. */
export async function backendFetch(path: string, opts: BackendOptions = {}): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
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
