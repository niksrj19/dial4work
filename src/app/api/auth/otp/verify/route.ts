import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/backend';
import { homeFor, Role } from '@/lib/auth/roles';
import { forbiddenOrigin, isSameOrigin, setSession } from '@/lib/auth/session.server';

/**
 * POST { phone, code } → verifies the OTP, stores BOTH tokens in httpOnly cookies and
 * returns only the user + where to go next. Tokens never reach the browser's JavaScript.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const body = await req.json().catch(() => ({}));
  const res = await backendFetch('/auth/otp/verify', {
    method: 'POST',
    body: { phone: body.phone, code: body.code, deviceId: req.cookies.get('sm_device')?.value },
    lang: req.cookies.get('lang')?.value,
  });
  if (!res.ok) return new NextResponse(res.body, { status: res.status, headers: { 'Content-Type': 'application/json' } });

  const data = (await res.json()) as { user: { roles: Role[] }; tokens: { accessToken: string; refreshToken: string }; isNewUser: boolean };
  const out = NextResponse.json({ user: data.user, isNewUser: data.isNewUser, redirectTo: homeFor(data.user.roles) });
  setSession(out, data.tokens);
  return out;
}
