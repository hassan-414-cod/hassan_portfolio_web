import { lookup } from 'node:dns/promises';
import net from 'node:net';

/* Fetching a web address that an admin typed in. The server must never be tricked into reading
   private or internal addresses (localhost, the cloud provider's metadata service, a home router…),
   so every address, and every redirect, is checked first. */

function privateV4(ip: string): boolean {
  const [a, b] = ip.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function privateIp(ip: string): boolean {
  if (net.isIPv4(ip)) return privateV4(ip);
  const v6 = ip.toLowerCase();
  if (v6 === '::' || v6 === '::1') return true;
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return privateV4(mapped[1]);
  return /^(fc|fd|fe[89ab])/.test(v6) || v6.startsWith('ff');
}

/** Returns a clean URL, or throws a message that is safe to show to the admin. */
export async function assertPublicUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new Error('That does not look like a web address. Start it with https://');
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('Only http:// and https:// addresses can be used.');
  if (u.username || u.password) throw new Error('Remove the user name and password from the address.');
  if (u.port && u.port !== '80' && u.port !== '443') throw new Error('That port is not allowed.');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Private addresses cannot be used.');
  }
  const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (addrs.length === 0) throw new Error('That website could not be found. Check the address.');
  if (addrs.some((a) => privateIp(a.address))) throw new Error('Private addresses cannot be used.');
  return u;
}

/** A GET request that follows at most 4 redirects, checking each one, with a time limit. */
export async function safeGet(raw: string, init: { accept?: string; timeoutMs?: number } = {}): Promise<{ res: Response; url: URL }> {
  let url = await assertPublicUrl(raw);
  const signal = AbortSignal.timeout(init.timeoutMs ?? 12000);
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(url, {
      redirect: 'manual',
      signal,
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; PortfolioPreview/1.0)',
        accept: init.accept || '*/*',
        'accept-language': 'en-US,en;q=0.9',
      },
    }).catch((e: any) => {
      throw new Error(e?.name === 'TimeoutError' ? 'The website took too long to answer.' : 'The website could not be reached.');
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      url = await assertPublicUrl(new URL(res.headers.get('location')!, url).toString());
      continue;
    }
    return { res, url };
  }
  throw new Error('The website redirected too many times.');
}

/** Reads a response body, giving up once it is bigger than maxBytes. */
export async function readLimited(res: Response, maxBytes: number): Promise<Uint8Array | null> {
  const reader = res.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** Reads at most maxBytes of a response and ignores the rest (enough to find the pictures on a very big page). */
export async function readUpTo(res: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = res.body?.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (reader && total < maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  await reader?.cancel().catch(() => {});
  return Buffer.concat(chunks).subarray(0, maxBytes);
}
