import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/api/backend';
import { ACCESS_COOKIE } from '@/lib/auth/cookies';
import { endSession } from '@/lib/auth/session.server';

/**
 * Server pages land here when the API says the login has ended (an admin suspended, deleted or
 * changed the roles of this person). Server pages can't delete cookies, so this route does,
 * then opens the sign-in page.
 *
 * It only signs out if the API really refuses the token, so a link to this URL can't be used
 * to log someone out.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  const stillValid = token ? (await backendFetch('/me', { token }).catch(() => null))?.ok : false;
  if (stillValid) return NextResponse.redirect(new URL('/', req.url));
  const res = NextResponse.redirect(new URL('/login?ended=1', req.url));
  endSession(res);
  return res;
}
