import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/backend';
import { ACCESS_COOKIE, REFRESH_COOKIE, TokenPair } from '@/lib/auth/cookies';
import { forbiddenOrigin, isSameOrigin, refreshTokens, setSession } from '@/lib/auth/session.server';

/**
 * POST { phone, code } → verifies the one-time WhatsApp code for the signed-in account.
 * If the number belonged to an older account, the API merges this sign-in into it and returns
 * new tokens: they go straight into httpOnly cookies and are removed from the response body.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const body = await req.json().catch(() => ({}));
  const lang = req.cookies.get('lang')?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  let token = req.cookies.get(ACCESS_COOKIE)?.value;
  let rotated: TokenPair | null = null;
  if (!token && refreshToken) {
    rotated = await refreshTokens(refreshToken);
    token = rotated?.accessToken;
  }

  const send = (t?: string) => backendFetch('/auth/link/phone/verify', { method: 'POST', body: { phone: body.phone, code: body.code }, token: t, lang });
  let res = await send(token);
  if (res.status === 401 && refreshToken && !rotated) {
    rotated = await refreshTokens(refreshToken);
    if (rotated) res = await send(rotated.accessToken);
  }
  if (!res.ok) {
    const out = new NextResponse(res.body, { status: res.status, headers: { 'Content-Type': 'application/json' } });
    if (rotated) setSession(out, rotated);
    return out;
  }

  const data = (await res.json()) as { user: unknown; merged: boolean; tokens?: TokenPair };
  const out = NextResponse.json({ user: data.user, merged: data.merged });
  if (data.tokens) setSession(out, data.tokens); // now signed in as the older (merged) account
  else if (rotated) setSession(out, rotated);
  return out;
}
