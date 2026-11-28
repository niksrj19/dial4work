import { describe, expect, it } from 'vitest';
import { clientHeaders } from '@/lib/api/backend';

const SECRET = 'shared-secret-with-the-api-0123456789abcdef';

describe('clientHeaders (visitor IP passed to the API)', () => {
  it('sends the platform-provided IP with the shared secret, plus the user agent', () => {
    const h = new Headers({ 'x-real-ip': '49.36.10.20', 'x-forwarded-for': '49.36.10.20, 76.76.21.1', 'user-agent': 'Mozilla/5.0 Android' });
    expect(clientHeaders(h, SECRET)).toEqual({ 'X-Client-IP': '49.36.10.20', 'X-Internal-Secret': SECRET, 'User-Agent': 'Mozilla/5.0 Android' });
  });
  it('falls back to the first X-Forwarded-For entry', () => {
    expect(clientHeaders(new Headers({ 'x-forwarded-for': '1.2.3.4, 10.0.0.1' }), SECRET)).toEqual({ 'X-Client-IP': '1.2.3.4', 'X-Internal-Secret': SECRET });
  });
  it('without a secret configured, no IP is sent (the API would ignore it anyway)', () => {
    expect(clientHeaders(new Headers({ 'x-real-ip': '1.2.3.4' }), '')).toEqual({});
    expect(clientHeaders(null, SECRET)).toEqual({});
  });
});
