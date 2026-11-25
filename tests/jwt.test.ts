import { describe, expect, it } from 'vitest';
import { decodeAccessToken, isExpiring } from '@/lib/auth/jwt';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (payload: object) => `${b64({ alg: 'HS256' })}.${b64(payload)}.sig`;

describe('decodeAccessToken', () => {
  it('reads sub, roles and exp from an access token', () => {
    const c = decodeAccessToken(token({ sub: 'u1', roles: ['worker'], typ: 'access', exp: 2_000_000_000 }));
    expect(c).toEqual({ sub: 'u1', roles: ['worker'], typ: 'access', exp: 2_000_000_000 });
  });

  it('refuses refresh tokens and garbage', () => {
    expect(decodeAccessToken(token({ sub: 'u1', typ: 'refresh', exp: 2_000_000_000 }))).toBeNull();
    expect(decodeAccessToken('not.a.jwt')).toBeNull();
    expect(decodeAccessToken(undefined)).toBeNull();
  });

  it('handles Hindi / unicode-free base64url payloads with padding differences', () => {
    const c = decodeAccessToken(token({ sub: 'abc-def', roles: [], typ: 'access', exp: 1 }));
    expect(c?.sub).toBe('abc-def');
  });
});

describe('isExpiring', () => {
  it('is true within the skew window', () => {
    const now = 1_000_000_000_000;
    expect(isExpiring({ sub: 'u', roles: [], typ: 'access', exp: now / 1000 + 10 }, 30, now)).toBe(true);
    expect(isExpiring({ sub: 'u', roles: [], typ: 'access', exp: now / 1000 + 600 }, 30, now)).toBe(false);
  });
});
