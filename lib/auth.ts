import crypto from 'node:crypto';
import { cookies } from 'next/headers';

/*
  Admin login. The password is never in the code: it comes from the ADMIN_PASSWORD
  environment variable.
  - NO password set: the admin is OPEN. Anyone who visits /admin can edit the site.
  - Password set: /admin asks for it, and a correct password gives a signed cookie for 7 days.
  To lock the admin, just add ADMIN_PASSWORD (and ADMIN_SECRET) and redeploy.
*/

export const SESSION_COOKIE = 'admin_session';
const SESSION_SECONDS = 60 * 60 * 24 * 7;

/** True when a password is set, so /admin must be logged into. False means the admin is open. */
export function loginRequired(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function key(): string {
  return process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || '';
}

function sign(value: string): string {
  return crypto.createHmac('sha256', key()).update(value).digest('base64url');
}

function sameString(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkPassword(input: string): boolean {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  return sameString(input, real);
}

export function createSessionValue(): string {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = String(expires);
  return `${payload}.${sign(payload)}`;
}

function sessionValid(value: string | undefined): boolean {
  if (!value) return false;
  const [payload, sig] = value.split('.');
  if (!payload || !sig || !sameString(sig, sign(payload))) return false;
  return Number(payload) > Math.floor(Date.now() / 1000);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_SECONDS,
};

/** True when the visitor may use the admin: always, if no password is set; otherwise only with a valid login cookie. */
export async function isAdmin(): Promise<boolean> {
  if (!loginRequired()) return true;
  const jar = await cookies();
  return sessionValid(jar.get(SESSION_COOKIE)?.value);
}

/** Blocks requests that come from another website. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // same-site requests from some browsers omit it; the strict cookie still protects us
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}
