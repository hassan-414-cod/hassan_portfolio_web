import { NextResponse } from 'next/server';
import { sameOrigin } from '../../../lib/auth';
import { sanitizeEnquiry } from '../../../lib/enquiry';
import { saveEnquiry } from '../../../lib/storage';

export const dynamic = 'force-dynamic';

// Very small guard against floods: at most 5 messages per visitor address every 10 minutes.
// (Memory is per server instance, so this is a best-effort brake, not a guarantee.)
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;

function tooMany(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (Number(req.headers.get('content-length') || 0) > 20_000) {
    return NextResponse.json({ error: 'That message is too long.' }, { status: 413 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Please fill in the form.' }, { status: 400 });

  // Bots fill the hidden "website" box or send the form instantly. Pretend it worked, save nothing.
  const sentAt = Number((body as any).startedAt);
  const tooFast = Number.isFinite(sentAt) && Date.now() - sentAt < 2500;
  if (((body as any).website ?? '') !== '' || tooFast) return NextResponse.json({ ok: true });

  const ip = (req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (tooMany(ip)) {
    return NextResponse.json({ error: 'You have sent a few messages already. Please try again in a little while, or email me directly.' }, { status: 429 });
  }

  let clean;
  try {
    clean = sanitizeEnquiry(body);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Some details are not valid.' }, { status: 400 });
  }

  try {
    await saveEnquiry(clean);
  } catch (e) {
    console.error('Could not save an enquiry:', e);
    return NextResponse.json({ error: 'Sorry, the message could not be sent. Please email or call me instead.' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
