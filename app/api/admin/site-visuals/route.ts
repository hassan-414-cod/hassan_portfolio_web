import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '../../../../lib/auth';
import { saveUpload } from '../../../../lib/storage';
import { assertPublicUrl, readLimited, safeGet } from '../../../../lib/safe-fetch';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the page screenshot can take a while

/* Admin helper: given a website address it finds pictures for a brand.
     action "scan"       – reads the page and lists its social image and the larger pictures on it
     action "screenshot" – takes a picture of the page itself and stores it
     action "import"     – copies one picture from the web into this site's own storage
   Only a logged-in admin can use it, and addresses that point at private networks are refused. */

const MAX_HTML = 1_500_000;
const MAX_IMAGE = 4 * 1024 * 1024;
const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#038;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function attr(tag: string, name: string): string {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? decode(m[2] ?? m[3] ?? m[4] ?? '').trim() : '';
}

function meta(html: string, key: string): string {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const k = (attr(tag, 'property') || attr(tag, 'name')).toLowerCase();
    if (k === key) return attr(tag, 'content');
  }
  return '';
}

function absolute(href: string, base: URL): string {
  try {
    const u = new URL(href, base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

const SKIP = /(logo|icon|favicon|sprite|avatar|pixel|blank|placeholder|spacer|badge|loader|arrow|flag|emoji|tracking|gravatar|mouse|cursor|divider|shape|pattern)/i;

function pageImages(html: string, base: URL): string[] {
  const found: string[] = [];
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    let src = attr(tag, 'data-src') || attr(tag, 'data-lazy-src') || attr(tag, 'src');
    const srcset = attr(tag, 'srcset') || attr(tag, 'data-srcset');
    if (srcset) {
      // the widest picture in the srcset
      const best = srcset
        .split(',')
        .map((p) => p.trim().split(/\s+/))
        .map(([u, w]) => ({ u, w: parseInt(w || '0', 10) || 0 }))
        .sort((a, b) => b.w - a.w)[0];
      if (best?.u && (best.w >= 500 || !src)) src = best.u;
    }
    if (!src || src.startsWith('data:')) continue;
    const abs = absolute(src, base);
    if (!abs || /\.svg(\?|$)/i.test(abs) || SKIP.test(abs)) continue;
    const size = abs.match(/-(\d{2,4})x(\d{2,4})\.(jpe?g|png|webp|avif)/i);
    if (size && Number(size[1]) < 400) continue;
    const w = parseInt(attr(tag, 'width'), 10);
    if (w && w < 300) continue;
    if (!found.includes(abs)) found.push(abs);
    if (found.length >= 10) break;
  }
  return found;
}

async function scan(rawUrl: string) {
  const { res, url } = await safeGet(rawUrl, { accept: 'text/html,application/xhtml+xml' });
  if (!res.ok) throw new Error(`The website answered with an error (${res.status}).`);
  const bytes = await readLimited(res, MAX_HTML);
  // a very big page is still useful: fall back to reading the start of it
  const html = new TextDecoder().decode(bytes || new Uint8Array());
  if (!html) throw new Error('The page was empty or too large to read.');

  const og = absolute(meta(html, 'og:image') || meta(html, 'og:image:url') || meta(html, 'twitter:image') || meta(html, 'twitter:image:src'), url);
  const title = meta(html, 'og:title') || decode((html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim());
  const description = meta(html, 'og:description') || meta(html, 'description');
  const images = pageImages(html, url).filter((u) => u !== og);
  return { url: url.toString(), title: title.slice(0, 120), description: description.slice(0, 300), og, images };
}

async function importImage(rawUrl: string, timeoutMs = 12000): Promise<string> {
  const { res } = await safeGet(rawUrl, { accept: 'image/*', timeoutMs });
  if (!res.ok) throw new Error('That picture could not be downloaded.');
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!TYPES[type]) throw new Error('That file is not a JPG, PNG, WebP, AVIF or GIF picture.');
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_IMAGE) throw new Error('That picture is over 4 MB, which is too big.');
  const bytes = await readLimited(res, MAX_IMAGE);
  if (!bytes) throw new Error('That picture is over 4 MB, which is too big.');
  const path = new URL(rawUrl).pathname.split('/').pop() || 'picture';
  const name = path.includes('.') ? path : `${path}.${TYPES[type]}`;
  return saveUpload(new File([Buffer.from(bytes)], name, { type: type === 'image/jpg' ? 'image/jpeg' : type }));
}

// Two free screenshot services are tried in turn, so one being busy or out of free requests does not stop the feature.
async function viaThum(target: string): Promise<string> {
  // exactly 1440 x 900 (the same 8:5 shape as the home cards, so the top of the page, nav bar included, is never trimmed); waits 6 s so pictures that fade in are visible
  return importImage(`https://image.thum.io/get/width/1440/viewportWidth/1440/crop/900/wait/6/noanimate/${target}`, 50000);
}

async function viaMicrolink(target: string): Promise<string> {
  const api = new URL('https://api.microlink.io/');
  api.searchParams.set('url', target);
  api.searchParams.set('screenshot', 'true');
  api.searchParams.set('meta', 'false');
  api.searchParams.set('viewport.width', '1440');
  api.searchParams.set('viewport.height', '900');
  api.searchParams.set('viewport.deviceScaleFactor', '1');
  api.searchParams.set('waitUntil', 'networkidle2'); // lets the page finish loading and animating in
  api.searchParams.set('waitForTimeout', '6000');
  const r = await fetch(api, { signal: AbortSignal.timeout(50000) }).catch(() => null);
  if (!r) throw new Error('The screenshot service did not answer.');
  const json: any = await r.json().catch(() => null);
  const shot = json?.data?.screenshot?.url;
  if (!r.ok || typeof shot !== 'string') throw new Error(r.status === 429 ? 'rate-limit' : 'no-screenshot');
  let host = '';
  try {
    host = new URL(shot).hostname;
  } catch {}
  if (!/(^|\.)microlink\.io$/.test(host)) throw new Error('The screenshot service sent an unexpected address.');
  return importImage(shot, 30000);
}

async function screenshot(rawUrl: string): Promise<string> {
  const target = (await assertPublicUrl(rawUrl)).toString();
  try {
    return await viaThum(target);
  } catch {
    try {
      return await viaMicrolink(target);
    } catch (e: any) {
      throw new Error(
        e?.message === 'rate-limit'
          ? 'The free screenshot services are busy right now. Try again in a little while, or use one of the pictures found on the page.'
          : 'A screenshot of that page could not be taken. You can still use the pictures found on the page.',
      );
    }
  }
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const url = typeof body?.url === 'string' ? body.url.slice(0, 600) : '';
  if (!url) return NextResponse.json({ error: 'No address was sent.' }, { status: 400 });

  try {
    if (body.action === 'scan') return NextResponse.json({ ok: true, ...(await scan(url)) });
    if (body.action === 'screenshot') return NextResponse.json({ ok: true, url: await screenshot(url) });
    if (body.action === 'import') return NextResponse.json({ ok: true, url: await importImage(url) });
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Something went wrong.' }, { status: 400 });
  }
}
