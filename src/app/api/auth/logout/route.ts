import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/backend';
import { REFRESH_COOKIE } from '@/lib/auth/cookies';
import { endSession, forbiddenOrigin, isSameOrigin } from '@/lib/auth/session.server';

/** Revokes the refresh token on the API and clears both cookies. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const rt = req.cookies.get(REFRESH_COOKIE)?.value;
  if (rt) await backendFetch('/auth/logout', { method: 'POST', body: { refreshToken: rt } }).catch(() => undefined);
  const res = new NextResponse(null, { status: 204 });
  endSession(res);
  return res;
}
