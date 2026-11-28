import 'server-only';

/** Server-side configuration. Never import this from a client component. */
export const env = {
  backendUrl: (process.env.BACKEND_URL ?? 'http://localhost:3000/api/v1').replace(/\/+$/, ''),
  accessTtlSec: Number(process.env.ACCESS_TOKEN_TTL_MIN ?? 15) * 60,
  refreshTtlSec: Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 90) * 86_400,
  appOrigin: process.env.APP_ORIGIN ?? 'http://localhost:3001',
  isProd: process.env.NODE_ENV === 'production',
  /** Shared with the API (INTERNAL_API_SECRET): lets the API trust the visitor IP we pass on. */
  internalApiSecret: process.env.INTERNAL_API_SECRET ?? '',
};
