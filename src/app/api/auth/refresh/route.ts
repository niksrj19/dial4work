import { NextRequest, NextResponse } from 'next/server';
import { REFRESH_COOKIE } from '@/lib/auth/cookies';
import { decodeAccessToken } from '@/lib/auth/jwt';
import { homeFor } from '@/lib/auth/roles';
import { endSession, forbiddenOrigin, isSameOrigin, refreshTokens, setSession } from '@/lib/auth/session.server';

/** Rotates the session now — used right after choosing a role so the new role takes effect. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return forbiddenOrigin();
  const rt = req.cookies.get(REFRESH_COOKIE)?.value;
  const tokens = rt ? await refreshTokens(rt) : null;
  if (!tokens) {
    const res = NextResponse.json({ statusCode: 401, code: 'REFRESH_INVALID', message: 'Session expired' }, { status: 401 });
    endSession(res);
    return res;
  }
  const roles = decodeAccessToken(tokens.accessToken)?.roles ?? [];
  const res = NextResponse.json({ roles, redirectTo: homeFor(roles) });
  setSession(res, tokens);
  return res;
}
