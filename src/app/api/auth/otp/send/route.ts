import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/backend';
import { forbiddenOrigin, isSameOrigin } from '@/lib/auth/session.server';

/** POST { phone } → asks the API to send a WhatsApp OTP. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const body = await req.json().catch(() => ({}));
  const res = await backendFetch('/auth/otp/send', {
    method: 'POST',
    body: { phone: body.phone, turnstileToken: body.turnstileToken },
    lang: req.cookies.get('lang')?.value,
  });
  return new NextResponse(res.body, { status: res.status, headers: { 'Content-Type': 'application/json' } });
}
