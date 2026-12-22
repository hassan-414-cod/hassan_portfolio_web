import { NextResponse } from 'next/server';
import { isAdmin, sameOrigin } from '../../../../lib/auth';
import { saveUpload } from '../../../../lib/storage';
import { assertPublicUrl, readLimited, readUpTo, safeGet } from '../../../../lib/safe-fetch';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the page screenshot can take a while

/* Admin helper: given a website address it finds pictures for a brand.
     action "scan"       – reads the page and lists its social image and the larger pictures on it
     action "screenshot" – takes a picture of the page itself and stores it
     action "import"     – copies one picture from the web into this site's own storage
   Only a logged-in admin can use it, and addresses that point at private networks are refused. */

const MAX_HTML = 4_000_000; // a longer page is read up to here
const SCAN_BUDGET = 48_000; // the whole exploring step must finish within this, under the 60 s server limit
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

function widest(srcset: string): string {
  const best = srcset
    .split(',')
    .map((p) => p.trim().split(/\s+/))
    .map(([u, w]) => ({ u, w: parseInt(w || '0', 10) || 0 }))
    .filter((x) => x.u)
    .sort((a, b) => b.w - a.w)[0];
  return best?.u || '';
}

function okImage(abs: string): boolean {
  if (!abs || /\.svg(\?|$)/i.test(abs) || SKIP.test(abs)) return false;
  const size = abs.match(/-(\d{2,4})x(\d{2,4})\.(jpe?g|png|webp|avif)/i);
  return !(size && Number(size[1]) < 400);
}

function pageImages(html: string, base: URL): string[] {
  const found: string[] = [];
  const add = (raw: string) => {
    if (!raw || raw.startsWith('data:')) return;
    const abs = absolute(raw, base);
    if (okImage(abs) && !found.includes(abs)) found.push(abs);
  };
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    const w = parseInt(attr(tag, 'width'), 10);
    if (w && w < 300) continue;
    const srcset = attr(tag, 'srcset') || attr(tag, 'data-srcset');
    const src = attr(tag, 'data-src') || attr(tag, 'data-lazy-src') || attr(tag, 'src');
    const wide = srcset ? widest(srcset) : '';
    add(wide && /\s\d{3,4}w/.test(srcset) ? wide : src || wide);
  }
  for (const tag of html.match(/<source\b[^>]*>/gi) || []) add(widest(attr(tag, 'srcset') || attr(tag, 'data-srcset')));
  // pictures set as CSS backgrounds, which many sliders and hero banners use
  for (const m of html.matchAll(/(?:background(?:-image)?\s*:[^;"']*|data-bg(?:-image)?\s*=\s*["'])url\(\s*["']?([^"')\s]+)/gi)) add(decode(m[1]));
  return found;
}

const MAX_PAGES = 8; // pages read besides the first one
const PER_PAGE = 14; // pictures kept per page
const PAGE_WORDS = /(about|service|product|portfolio|work|project|gallery|case|collection|shop|catalog|package|tour|brand|solution|team|contact|offer|menu|store|our)/i;
const PAGE_SKIP = /(login|log-in|signin|sign-in|register|signup|cart|checkout|account|privacy|terms|cookie|policy|wp-admin|wp-login|wp-json|feed|author|tag\/|category\/|search|\.(pdf|jpe?g|png|gif|webp|svg|zip|mp4|mp3|docx?|xlsx?|xml|css|js)$)/i;

function sameSite(a: URL, b: URL): boolean {
  return a.hostname.replace(/^www\./, '') === b.hostname.replace(/^www\./, '');
}

/** The pages this page links to inside the same website, most promising first. */
function internalLinks(html: string, base: URL): URL[] {
  const seen = new Set<string>([base.origin + base.pathname.replace(/\/$/, '')]);
  const out: { u: URL; score: number }[] = [];
  for (const tag of html.match(/<a\b[^>]*>/gi) || []) {
    const href = attr(tag, 'href');
    if (!href || /^(#|mailto:|tel:|javascript:)/i.test(href)) continue;
    let u: URL;
    try {
      u = new URL(href, base);
    } catch {
      continue;
    }
    if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !sameSite(u, base) || u.search) continue;
    u.hash = '';
    const key = u.origin + u.pathname.replace(/\/$/, '');
    if (seen.has(key) || u.pathname === '/' || PAGE_SKIP.test(u.pathname)) continue;
    seen.add(key);
    // short, meaningful paths come first
    const depth = u.pathname.split('/').filter(Boolean).length;
    out.push({ u, score: (PAGE_WORDS.test(u.pathname) ? 10 : 0) - depth });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, MAX_PAGES).map((x) => x.u);
}

type PageResult = { url: string; title: string; images: string[] };

type ReadResult = { html: string; url: URL; reason?: undefined } | { reason: string; html?: undefined; url?: undefined };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The same address, then with www added or removed: some servers only answer one of the two. */
function variants(raw: string): string[] {
  const out = [raw];
  try {
    const u = new URL(raw.trim());
    const w = new URL(u);
    w.hostname = u.hostname.startsWith('www.') ? u.hostname.slice(4) : `www.${u.hostname}`;
    out.push(w.toString());
  } catch {}
  return out;
}

/** Reads a page, trying again when the server drops the connection, is slow or is briefly busy. */
async function readPage(addresses: string[], until: number, perTry: number): Promise<ReadResult> {
  let reason = 'The website did not answer in time.';
  for (let i = 0; i < addresses.length; i++) {
    const left = until - Date.now();
    if (left < 3000) break;
    if (i > 0) await wait(700);
    try {
      const { res, url } = await safeGet(addresses[i], { accept: 'text/html,application/xhtml+xml', timeoutMs: Math.min(perTry, left) });
      if (!res.ok) {
        reason = res.status === 401 || res.status === 403
          ? `The website refuses to be read automatically (error ${res.status}).`
          : `The website answered with an error (${res.status}).`;
        await res.body?.cancel().catch(() => {});
        if (res.status === 429 || res.status >= 500) continue; // busy: worth another try
        break;
      }
      const html = new TextDecoder().decode(await readUpTo(res, MAX_HTML));
      const type = res.headers.get('content-type') || '';
      if (type.includes('html') || /^\s*</.test(html)) return { html, url };
      reason = 'That address is not a web page.';
      break;
    } catch (e: any) {
      reason = e?.name === 'TimeoutError' ? 'The website took too long to answer.' : e?.message && !/terminated|aborted|fetch/i.test(e.message) ? e.message : 'The website dropped the connection.';
    }
  }
  return { reason };
}

function describe(html: string, url: URL, seen: Set<string>): PageResult & { og: string } {
  const og = absolute(meta(html, 'og:image') || meta(html, 'og:image:url') || meta(html, 'twitter:image') || meta(html, 'twitter:image:src'), url);
  const title = meta(html, 'og:title') || decode((html.match(/<title[^>]*>([^<]*)/i)?.[1] || '').trim());
  // each picture is listed once, on the first page where it appears
  const images = [og, ...pageImages(html, url)]
    .filter((u, i, all) => !!u && all.indexOf(u) === i && !seen.has(u))
    .slice(0, PER_PAGE);
  images.forEach((u) => seen.add(u));
  return { url: url.toString(), title: title.slice(0, 100), images, og };
}

async function scan(rawUrl: string) {
  await assertPublicUrl(rawUrl); // a mistyped or private address is reported straight away
  const until = Date.now() + SCAN_BUDGET;
  const [main, withOrWithoutWww] = variants(rawUrl);
  const first = await readPage([main, main, ...(withOrWithoutWww ? [withOrWithoutWww] : [])], until - 8000, 15000);
  if (first.reason !== undefined) {
    // not a dead end: the home page is still listed, so it can be screenshotted
    return {
      url: rawUrl,
      title: '',
      description: '',
      og: '',
      pages: [{ url: rawUrl, title: '', images: [] as string[] }],
      warning: `${first.reason} Its pictures could not be collected this time. A screenshot can still be taken, or press Fetch visuals again in a minute.`,
    };
  }

  const seen = new Set<string>();
  const home = describe(first.html, first.url, seen);
  const description = meta(first.html, 'og:description') || meta(first.html, 'description');

  // go deeper: read the pages it links to, three at a time so a small server is not swamped
  const links = internalLinks(first.html, first.url);
  const results: ReadResult[] = [];
  let next = 0;
  const worker = async () => {
    while (next < links.length) {
      const i = next++;
      const link = links[i].toString();
      results[i] = await readPage([link, link], until, 15000);
    }
  };
  await Promise.all([worker(), worker(), worker()]);

  const pages: PageResult[] = [{ url: home.url, title: home.title, images: home.images }];
  for (const r of results) {
    if (!r || r.reason !== undefined) continue;
    const p = describe(r.html, r.url, seen);
    // a page with no pictures in its code (its content is built in the browser) is still listed: it can be screenshotted
    pages.push({ url: p.url, title: p.title, images: p.images });
  }

  return {
    url: first.url.toString(),
    title: home.title,
    description: description.slice(0, 300),
    og: home.og,
    pages,
    warning: '',
  };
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
