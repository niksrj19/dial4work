import type { Role } from './roles';

export interface AccessClaims {
  sub: string;
  roles: Role[];
  typ: 'access';
  exp: number;
}

/**
 * Reads the payload of our access token WITHOUT verifying the signature.
 * Used only for routing decisions (which page to show). Every API call is still verified
 * by the backend, so a forged cookie can at most render an empty page.
 * Works in the Edge runtime (middleware): no Node APIs.
 */
export function decodeAccessToken(token: string | undefined | null): AccessClaims | null {
  if (!token) return null;
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
    const claims = JSON.parse(json) as Partial<AccessClaims>;
    if (claims.typ !== 'access' || typeof claims.sub !== 'string' || typeof claims.exp !== 'number') return null;
    return { sub: claims.sub, roles: Array.isArray(claims.roles) ? claims.roles : [], typ: 'access', exp: claims.exp };
  } catch {
    return null;
  }
}

/** True when the token expires within `skewSec` seconds (refresh a little early). */
export const isExpiring = (claims: AccessClaims, skewSec = 30, nowMs = Date.now()) => claims.exp * 1000 - nowMs < skewSec * 1000;
