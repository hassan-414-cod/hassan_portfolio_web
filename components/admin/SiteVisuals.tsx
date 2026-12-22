'use client';

import { useEffect, useRef, useState } from 'react';

/* "Website link" field for a brand. Paste a link and the website is explored for you: the home page and the pages
   it links to (About, Services, Products…) are read and every picture found is listed, grouped by page. Any page can
   also be screenshotted. Each picture can be used as the cover, added to the slideshow of the home card, or added to
   the gallery. Everything chosen is copied into this site's own storage. */

type Page = { url: string; title: string; images: string[] };

const HOME = 'home'; // where the first screenshot is kept, whatever address the site redirects to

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

function pageName(p: Page): string {
  let path = '/';
  try {
    path = new URL(p.url).pathname;
  } catch {}
  return path === '/' ? 'Home page' : path.replace(/^\/|\/$/g, '');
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
  const [pages, setPages] = useState<Page[]>([]);
  const [shots, setShots] = useState<Record<string, string>>({}); // page address -> its stored screenshot
  const [scanned, setScanned] = useState(false);
  const [busy, setBusy] = useState<'' | 'scan' | 'shot' | 'all'>('');
  const [progress, setProgress] = useState('');
  const [importing, setImporting] = useState('');
  const [error, setError] = useState('');
  const [warning, setWarning] = useState(''); // the site could not be read: its pictures are missing
  const [note, setNote] = useState('');
  const lastFetched = useRef(website.trim()); // a link that was already saved is not screenshotted again just by opening the brand
  const autoCover = useRef(''); // the cover this tool put there, so it may be replaced by the next link
  const run = useRef(0);
  const coverNow = useRef(cover);
  coverNow.current = cover;
  const coversNow = useRef(covers);
  coversNow.current = covers;
  const saved = useRef<Record<string, string>>({}); // picture on the web -> its copy in this site's storage

  function scanPage(url: string, id: number) {
    return call({ action: 'scan', url })
      .then((r) => {
        if (id !== run.current) return;
        setPages(r.pages || []);
        setWarning(r.warning || '');
        setScanned(true);
      })
      .catch((e) => {
        if (id !== run.current) return;
        // even then, keep the home page listed so a screenshot of it has somewhere to appear
        setPages([{ url, title: '', images: [] }]);
        setWarning(e.message);
        setScanned(true);
      });
  }

  /** Screenshot of one page. `auto` lets it become the home card picture when the card has none yet. */
  function shootPage(url: string, id: number, auto: boolean, key: string = url) {
    return call({ action: 'screenshot', url })
      .then((r) => {
        if (id !== run.current) return;
        saved.current[r.url] = r.url;
        setShots((s) => ({ ...s, [key]: r.url }));
        if (!auto) return;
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

  // a newly typed or pasted link: explore the website and screenshot its first page together
  async function fetchAll(url: string) {
    const id = ++run.current;
    lastFetched.current = url.trim();
    setError('');
    setNote('');
    setWarning('');
    setPages([]);
    setShots({});
    setScanned(false);
    setBusy('shot');
    await Promise.all([scanPage(url, id), shootPage(url, id, true, HOME)]);
    if (id === run.current) setBusy('');
  }

  // a link that was already saved: only explore it again (uses no screenshot allowance)
  async function scanOnly(url: string) {
    const id = ++run.current;
    setError('');
    setBusy('scan');
    await scanPage(url, id);
    if (id === run.current) setBusy('');
  }

  /** The screenshot already taken of a listed page, if any. */
  const shotFor = (page: Page, i: number) => shots[page.url] || (i === 0 ? shots[HOME] : '') || '';

  async function shootOne(url: string) {
    const id = ++run.current;
    setError('');
    setNote('');
    setBusy('shot');
    await shootPage(url, id, false);
    if (id === run.current) setBusy('');
  }

  async function shootAll() {
    const id = ++run.current;
    setError('');
    setNote('');
    setBusy('all');
    const todo = pages.filter((p, i) => !shotFor(p, i));
    let next = 0;
    let done = 0;
    setProgress(`Screenshot 0 of ${todo.length}…`);
    // two at a time: faster, and still gentle on the free screenshot service
    const worker = async () => {
      while (id === run.current && next < todo.length) {
        const page = todo[next++];
        await shootPage(page.url, id, false);
        done++;
        if (id === run.current) setProgress(`Screenshot ${done} of ${todo.length}…`);
      }
    };
    await Promise.all([worker(), worker()]);
    if (id === run.current) {
      setBusy('');
      setProgress('');
    }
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
      let url = saved.current[remote] || '';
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

  const inShow = (src: string) => {
    const u = saved.current[src] || '';
    return !!u && covers.includes(u);
  };

  const total = pages.reduce((n, p) => n + p.images.length, 0) + Object.keys(shots).length;

  function tile(src: string, label: string, title: string) {
    return (
      <div key={src} className="admin-visual">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = 'none')}
        />
        <b>{label}</b>
        <div className="admin-row">
          <button type="button" className="admin-btn" disabled={importing !== ''} onClick={() => use('cover', src, label)}>
            {importing === src + 'cover' ? 'Saving…' : 'Use as cover'}
          </button>
          <button type="button" className={`admin-btn ghost${inShow(src) ? ' on' : ''}`} disabled={importing !== ''} onClick={() => use('slide', src, label)}>
            {importing === src + 'slide' ? 'Saving…' : inShow(src) ? '✓ In slideshow' : '+ Slideshow'}
          </button>
          <button type="button" className="admin-btn ghost" disabled={importing !== ''} onClick={() => use('gallery', src, title || label)}>
            {importing === src + 'gallery' ? 'Saving…' : '+ Gallery'}
          </button>
        </div>
      </div>
    );
  }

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
        Paste the brand&apos;s website and it is explored for you: the home page and the pages it links to (About, Services, Products…).
        Every picture found is listed below, page by page. The link is also shown on the brand page.
        Screenshots are taken by a free screenshot service.
      </small>

      {busy === 'scan' && <p className="admin-note">Exploring the website… slow sites can take half a minute.</p>}
      {busy === 'shot' && <p className="admin-note">Exploring the website and taking a picture of the page… this can take up to a minute.</p>}
      {busy === 'all' && <p className="admin-note">{progress || 'Taking screenshots…'}</p>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {note && !error && <p className="admin-note">{note}</p>}
      {warning && <p className="admin-error" role="alert">{warning}</p>}
      {scanned && !warning && (
        <small>
          Found {total} picture{total === 1 ? '' : 's'} on {pages.length} page{pages.length === 1 ? '' : 's'}.
        </small>
      )}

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

      {scanned && pages.length > 1 && (
        <p className="admin-note">
          <button type="button" className="admin-btn ghost" disabled={busy !== ''} onClick={shootAll}>
            Screenshot every page ({pages.filter((p, i) => !shotFor(p, i)).length})
          </button>
        </p>
      )}

      {pages.map((p, pi) => {
        const shot = shotFor(p, pi);
        const count = p.images.length + (shot ? 1 : 0);
        return (
          <details key={p.url} className="admin-page" open={pi === 0}>
            <summary>
              <span className="admin-page-name">{pageName(p)}</span>
              <small>{count} picture{count === 1 ? '' : 's'}</small>
            </summary>
            {p.title && <small className="admin-page-title">{p.title}</small>}
            {!shot && (
              <p className="admin-note">
                <button type="button" className="admin-btn ghost" disabled={busy !== ''} onClick={() => shootOne(p.url)}>
                  Take a screenshot of this page
                </button>
              </p>
            )}
            {p.images.length === 0 && !shot && !warning && (
              <small>No pictures could be read from this page&apos;s code (the site may build its pages in the browser). A screenshot still works.</small>
            )}
            <div className="admin-visuals">
              {shot && tile(shot, 'Screenshot', p.title)}
              {p.images.map((src, i) => tile(src, `Picture ${i + 1}`, p.title))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
