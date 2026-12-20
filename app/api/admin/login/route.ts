import { NextResponse } from 'next/server';
import { loginRequired, checkLogin, createSessionValue, sameOrigin, SESSION_COOKIE, sessionCookieOptions } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (!loginRequired()) return NextResponse.json({ ok: true }); // the admin is open: nothing to log into

  const body = await req.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.slice(0, 100) : '';
  const password = typeof body?.password === 'string' ? body.password.slice(0, 200) : '';

  if (!checkLogin(username, password)) {
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return NextResponse.json({ error: 'Wrong name or password.' }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionValue(), sessionCookieOptions);
  return res;
}
