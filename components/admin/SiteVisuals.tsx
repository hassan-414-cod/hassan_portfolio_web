'use client';

import { useEffect, useRef, useState } from 'react';

/* "Website link" field for a brand. Paste a link and the pictures of that website are fetched automatically:
   a screenshot of the page (put on the home card straight away when the card has no picture yet),
   the site's own social image, and the larger pictures found on the page. Each can be used as the cover
   or added to the gallery. Everything chosen is copied into this site's own storage. */

type Scan = { title: string; description: string; og: string; images: string[] };

async function call(body: Record<string, string>): Promise<any> {
  const res = await fetch('/api/admin/site-visuals', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || 'Something went wrong.');
  return json;
}

function validUrl(v: string): boolean {
  try {
    const u = new URL(v.trim());
    return (u.protocol === 'https:' || u.protocol === 'http:') && /\.[a-z]{2,}$/i.test(u.hostname);
  } catch {
    return false;
  }
}

export default function SiteVisuals({
  website,
  cover,
  covers,
  onWebsite,
  onCover,
  onCovers,
  onAddToGallery,
}: {
  website: string;
  cover: string;
  covers: string[];
  onWebsite: (v: string) => void;
  onCover: (url: string) => void;
  onCovers: (urls: string[]) => void;
  onAddToGallery: (url: string, title: string) => void;
}) {
  const [shot, setShot] = useState(''); // stored screenshot
  const [scan, setScan] = useState<Scan | null>(null);
  const [busy, setBusy] = useState<'' | 'shot' | 'scan'>('');
  const [importing, setImporting] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const lastFetched = useRef(website.trim()); // a link that was already saved is not fetched again just by opening the brand
  const autoCover = useRef(''); // the cover this tool put there, so it may be replaced by the next link
  const run = useRef(0);
  const coverNow = useRef(cover);
  coverNow.current = cover;
  const coversNow = useRef(covers);
  coversNow.current = covers;
  const saved = useRef<Record<string, string>>({}); // picture on the web -> its copy in this site's storage

  function scanPage(url: string, id: number) {
    return call({ action: 'scan', url })
      .then((r) => { if (id === run.current) setScan({ title: r.title, description: r.description, og: r.og, images: r.images }); })
      .catch((e) => { if (id === run.current) setError(e.message); });
  }

  function shootPage(url: string, id: number) {
    return call({ action: 'screenshot', url })
      .then((r) => {
        if (id !== run.current) return;
        setShot(r.url);
        saved.current[r.url] = r.url;
        // use it as the card picture when there is none yet, or when the last one also came from a link
        if (!coverNow.current || coverNow.current === autoCover.current) {
          autoCover.current = r.url;
          onCover(r.url);
          setNote('The page screenshot is now the home card picture. Pick another below if you prefer.');
        } else {
          setNote('The page screenshot is below. This brand already has a cover picture, so it was left as it is.');
        }
      })
      .catch((e) => { if (id === run.current) setError((prev) => prev || e.message); });
  }

  // a newly typed or pasted link: look at the page and take a screenshot together
  async function fetchAll(url: string) {
    const id = ++run.current;
    lastFetched.current = url.trim();
    setError('');
    setNote('');
    setShot('');
    setScan(null);
    setBusy('shot');
    await Promise.all([scanPage(url, id), shootPage(url, id)]);
    if (id === run.current) setBusy('');
  }

  // a link that was already saved: only look at the page again (quick, uses no screenshot allowance)
  async function scanOnly(url: string) {
    const id = ++run.current;
    setError('');
    setBusy('scan');
    await scanPage(url, id);
    if (id === run.current) setBusy('');
  }

  async function newShot() {
    const id = ++run.current;
    setError('');
    setNote('');
    setBusy('shot');
    await shootPage(website, id);
    if (id === run.current) setBusy('');
  }

  // opening a brand that has a link shows that website's pictures again
  useEffect(() => {
    if (validUrl(website)) scanOnly(website);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // fetch on its own a moment after a valid link is typed or pasted
  useEffect(() => {
    if (!validUrl(website) || website.trim() === lastFetched.current) return;
    const t = setTimeout(() => fetchAll(website), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [website]);

  async function use(kind: 'cover' | 'gallery' | 'slide', remote: string, label: string) {
    setError('');
    setImporting(remote + kind);
    try {
      let url = saved.current[remote] || (remote === shot ? remote : '');
      if (kind === 'slide' && url && coversNow.current.includes(url)) {
        // already in the slideshow: this click takes it out again
        onCovers(coversNow.current.filter((u) => u !== url));
        setNote('Removed from the slideshow.');
        return;
      }
      if (!url) url = (await call({ action: 'import', url: remote })).url;
      saved.current[remote] = url;
      if (kind === 'slide') {
        if (coversNow.current.length >= 8) throw new Error('The slideshow can hold up to 8 pictures.');
        onCovers([...coversNow.current, url]);
        setNote('Added to the slideshow. The home card fades through the cover and these pictures.');
      } else if (kind === 'cover') {
        autoCover.current = '';
        onCover(url);
        setNote('Cover picture changed.');
      } else {
        onAddToGallery(url, label);
        setNote('Added to the gallery below.');
      }
    } catch (e: any) {
      setError(e?.message || 'That picture could not be used.');
    } finally {
      setImporting('');
    }
  }

  const options: { src: string; label: string }[] = [];
  if (shot) options.push({ src: shot, label: 'Page screenshot' });
  if (scan?.og) options.push({ src: scan.og, label: 'Social image' });
  (scan?.images || []).forEach((src, i) => options.push({ src, label: `Picture ${i + 1}` }));

  const inShow = (src: string) => {
    const u = saved.current[src] || (src === shot ? src : '');
    return !!u && covers.includes(u);
  };

  return (
    <div className="admin-field">
      <span>Website link</span>
      <div className="admin-sitelink">
        <input
          type="text"
          inputMode="url"
          value={website}
          placeholder="https://their-website.com"
          aria-label="Website link"
          onChange={(e) => onWebsite(e.target.value)}
        />
        <button
          type="button"
          className="admin-btn"
          disabled={!validUrl(website) || busy !== ''}
          onClick={() => fetchAll(website)}
        >
          {busy ? 'Fetching…' : 'Fetch visuals'}
        </button>
      </div>
      <small>
        Paste the brand&apos;s website and its pictures are fetched for you. The link is also shown on the brand page.
        Pictures are taken from the public page by a screenshot service.
      </small>

      {busy === 'scan' && <p className="admin-note">Looking for pictures on the page…</p>}
      {busy === 'shot' && <p className="admin-note">Taking a picture of the page… this can take up to a minute.</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {note && !error && <p className="admin-note">{note}</p>}
      {scan?.title && <small>Found: {scan.title}</small>}

      {covers.length > 0 && (
        <div className="admin-show">
          <b>Home card slideshow</b>
          <div className="admin-show-row">
            {[cover, ...covers].filter((u, i, all) => !!u && all.indexOf(u) === i).map((u, i) => (
              <div key={u} className="admin-show-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" />
                {i === 0 ? (
                  <em>Cover</em>
                ) : (
                  <button type="button" aria-label="Remove from slideshow" onClick={() => onCovers(covers.filter((x) => x !== u))}>×</button>
                )}
              </div>
            ))}
          </div>
          <small>The card shows the cover first, then fades through these. Remove one with ×.</small>
        </div>
      )}

      {validUrl(website) && scan && !shot && busy === '' && (
        <p className="admin-note">
          <button type="button" className="admin-btn ghost" onClick={newShot}>Take a page screenshot</button>
        </p>
      )}

      {options.length > 0 && (
        <div className="admin-visuals">
          {options.map((o) => (
            <div key={o.src} className="admin-visual">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={o.label === 'Social image' ? 'is-logo' : undefined} src={o.src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = 'none')} />
              <b>{o.label}</b>
              <div className="admin-row">
                <button type="button" className="admin-btn" disabled={importing !== ''} onClick={() => use('cover', o.src, o.label)}>
                  {importing === o.src + 'cover' ? 'Saving…' : 'Use as cover'}
                </button>
                <button type="button" className={`admin-btn ghost${inShow(o.src) ? ' on' : ''}`} disabled={importing !== ''} onClick={() => use('slide', o.src, o.label)}>
                  {importing === o.src + 'slide' ? 'Saving…' : inShow(o.src) ? '✓ In slideshow' : '+ Slideshow'}
                </button>
                <button type="button" className="admin-btn ghost" disabled={importing !== ''} onClick={() => use('gallery', o.src, scan?.title || o.label)}>
                  {importing === o.src + 'gallery' ? 'Saving…' : '+ Gallery'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
