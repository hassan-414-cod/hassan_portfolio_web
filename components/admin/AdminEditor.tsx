'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_COVER,
  galleryTypes,
  slugify,
  type Brand,
  type GalleryItem,
  type SiteContent,
} from '../../lib/content';
import { Field, FrameField, ImageField } from './fields';

type Tab = 'home' | 'me' | 'brands' | 'tags' | 'settings';
type Status = { kind: 'ok' | 'error' | 'busy'; text: string } | null;

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home page', icon: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
  { id: 'me', label: 'Me page', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
  { id: 'brands', label: 'Brands', icon: 'M3 7h18v13H3zM8 7V4h8v3' },
  { id: 'tags', label: 'Tags', icon: 'M3 12V3h9l9 9-9 9zM7.5 7.5h.01' },
  { id: 'settings', label: 'Site settings', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 00-2-1.2L14.2 3h-4l-.4 2.7a7 7 0 00-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 000 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 002 1.2l.4 2.7h4l.4-2.7a7 7 0 002-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z' },
];

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return;
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
}

export default function AdminEditor({ initial, mode, locked }: { initial: SiteContent; mode: 'blob' | 'local' | 'none'; locked: boolean }) {
  const router = useRouter();
  const [data, setData] = useState<SiteContent>(initial);
  const [saved, setSaved] = useState<SiteContent>(initial);
  const [tab, setTab] = useState<Tab>('home');
  const [sel, setSel] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const [menu, setMenu] = useState(false); // phone: is the side menu open

  const dirty = JSON.stringify(data) !== JSON.stringify(saved);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function edit(fn: (d: SiteContent) => void) {
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setStatus(null);
  }

  async function save() {
    setStatus({ kind: 'busy', text: 'Saving…' });
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: data }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setStatus({ kind: 'error', text: 'You were logged out. Your changes are still here: log in again in another tab, then press Save.' });
        return;
      }
      if (!res.ok) {
        setStatus({ kind: 'error', text: json.error || 'Could not save.' });
        return;
      }
      setData(json.content);
      setSaved(json.content);
      setSel((s) => Math.min(s, json.content.brands.length - 1));
      setStatus({ kind: 'ok', text: 'Saved. The live site is updated.' });
    } catch {
      setStatus({ kind: 'error', text: 'Could not reach the server.' });
    }
  }

  async function logout() {
    if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return;
    await fetch('/api/admin/logout', { method: 'POST' });
    router.refresh();
  }

  const brand: Brand | undefined = data.brands[sel];

  function addBrand() {
    edit((d) => {
      let n = d.brands.length + 1;
      while (d.brands.some((b) => b.slug === `new-brand-${n}`)) n++;
      d.brands.push({
        slug: `new-brand-${n}`,
        name: 'New brand',
        discipline: '',
        categories: [],
        cover: DEFAULT_COVER,
        image: '',
        tagline: '',
        summary: '',
        client: '',
        scope: '',
        gallery: [],
      });
    });
    setSel(data.brands.length);
  }

  function addTag() {
    edit((d) => {
      let name = 'New tag';
      let n = 1;
      while (d.categories.some((c) => c.slug === slugify(name))) name = `New tag ${++n}`;
      d.categories.push({ slug: slugify(name), name });
    });
  }

  return (
    <div className={`admin-app${menu ? ' menu-open' : ''}`}>
      <aside className="admin-side" aria-label="Admin menu">
        <div className="admin-brand">
          <span className="admin-logo">HM</span>
          <div>
            <strong>Hassan Mahmud</strong>
            <small>Site admin</small>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'on' : ''}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => { setTab(t.id); setMenu(false); }}
            >
              <Icon d={t.icon} />
              <span>{t.label}</span>
              {t.id === 'brands' && <em>{data.brands.length}</em>}
              {t.id === 'tags' && <em>{data.categories.length}</em>}
            </button>
          ))}
        </nav>

        <div className="admin-side-foot">
          {status ? (
            <p className={`admin-status ${status.kind}`} role="status">{status.text}</p>
          ) : (
            <p className="admin-status">{dirty ? 'You have unsaved changes' : 'All changes saved'}</p>
          )}
          <button type="button" className="admin-btn primary wide" onClick={save} disabled={!dirty || status?.kind === 'busy'}>
            Save changes
          </button>
          <a className="admin-btn ghost wide" href="/" target="_blank" rel="noopener noreferrer">View site ↗</a>
          {locked && <button type="button" className="admin-btn ghost wide" onClick={logout}>Log out</button>}
        </div>
      </aside>

      <button type="button" className="admin-scrim" aria-label="Close menu" onClick={() => setMenu(false)} />

      <div className="admin-content">
        {/* phones only: a small strip to open the side menu and save */}
        <div className="admin-mobilebar">
          <button type="button" className="admin-btn ghost" onClick={() => setMenu(true)} aria-label="Open menu">☰ Menu</button>
          <strong>{TABS.find((t) => t.id === tab)?.label}</strong>
          <button type="button" className="admin-btn primary" onClick={save} disabled={!dirty || status?.kind === 'busy'}>Save</button>
        </div>

        <div className="admin-banners">
          {!locked && (
            <p className="admin-banner" role="note">
              This admin is open: anyone who has this address can edit the site. To lock it, set an ADMIN_PASSWORD setting (see .env.example).
            </p>
          )}
          {mode === 'none' && (
            <p className="admin-banner" role="alert">
              Saving is not turned on for the live site yet: connect a Vercel Blob store to this project and redeploy. Until then,
              edits cannot be saved or uploaded here.
            </p>
          )}
          {mode === 'local' && (
            <p className="admin-banner info">
              You are editing on your own computer. These edits are saved here only; to change the live site, use /admin on the live site.
            </p>
          )}
        </div>

      <main className="admin-main">
        {/* ---------------- HOME ---------------- */}
        {tab === 'home' && (
          <section className="admin-panel">
            <h2>Home page</h2>
            <ImageField
              label="Hero picture (top of the home page)"
              hint="The whole picture is shown at the top of the home page. A wide picture (16:9 or wider) with you on the right works best; the headline sits on the left."
              value={data.home.heroImage}
              onChange={(v) => edit((d) => { d.home.heroImage = v; d.home.heroZoom = 100; d.home.heroX = 78; d.home.heroY = 50; })}
            />
            <FrameField
              image={data.home.heroImage}
              zoom={data.home.heroZoom}
              x={data.home.heroX}
              y={data.home.heroY}
              defaults={{ zoom: 100, x: 78, y: 50 }}
              onChange={(v) => edit((d) => { d.home.heroZoom = v.zoom; d.home.heroX = v.x; d.home.heroY = v.y; })}
            />
            <Field
              label="Headline"
              hint="Press Enter for a new line. The orange full stop is added for you."
              multiline
              rows={2}
              value={data.home.heroTitle}
              onChange={(v) => edit((d) => { d.home.heroTitle = v; })}
            />
            <Field
              label="Line under the headline"
              multiline
              rows={2}
              value={data.home.heroSub}
              onChange={(v) => edit((d) => { d.home.heroSub = v; })}
            />
            <Field
              label="Heading above the brands"
              value={data.home.brandsTitle}
              onChange={(v) => edit((d) => { d.home.brandsTitle = v; })}
            />
            <div className="admin-two">
              <Field
                label="Bottom line: question"
                value={data.home.ctaTitle}
                onChange={(v) => edit((d) => { d.home.ctaTitle = v; })}
              />
              <Field
                label="Bottom line: link text"
                value={data.home.ctaLabel}
                onChange={(v) => edit((d) => { d.home.ctaLabel = v; })}
              />
            </div>
            <p className="admin-muted">The brand cards come from the Brands section, and the filter tabs from Tags.</p>
          </section>
        )}

        {/* ---------------- ME ---------------- */}
        {tab === 'me' && (
          <section className="admin-panel">
            <h2>Me page</h2>
            <ImageField
              label="Your photo"
              hint="Shown in the rounded panel on the right. A portrait (4:5) fits best."
              value={data.about.photo}
              onChange={(v) => edit((d) => { d.about.photo = v; })}
            />
            <Field
              label="Small label above the name"
              value={data.about.label}
              onChange={(v) => edit((d) => { d.about.label = v; })}
            />
            <Field
              label="Name"
              hint="Press Enter for a new line. The orange full stop is added for you."
              multiline
              rows={2}
              value={data.about.title}
              onChange={(v) => edit((d) => { d.about.title = v; })}
            />
            <Field
              label="Role (blue line)"
              value={data.about.role}
              onChange={(v) => edit((d) => { d.about.role = v; })}
            />

            <div className="admin-list-head">
              <span>Paragraphs</span>
              <button
                type="button"
                className="admin-btn"
                disabled={data.about.paragraphs.length >= 10}
                onClick={() => edit((d) => { d.about.paragraphs.push(''); })}
              >
                + Add paragraph
              </button>
            </div>
            {data.about.paragraphs.map((p, i) => (
              <div className="admin-item" key={i}>
                <Field
                  label={`Paragraph ${i + 1}`}
                  multiline
                  rows={3}
                  value={p}
                  onChange={(v) => edit((d) => { d.about.paragraphs[i] = v; })}
                />
                <div className="admin-row">
                  <button type="button" className="admin-btn ghost" disabled={i === 0} onClick={() => edit((d) => move(d.about.paragraphs, i, i - 1))}>↑ Up</button>
                  <button type="button" className="admin-btn ghost" disabled={i === data.about.paragraphs.length - 1} onClick={() => edit((d) => move(d.about.paragraphs, i, i + 1))}>↓ Down</button>
                  <button type="button" className="admin-btn danger" onClick={() => edit((d) => { d.about.paragraphs.splice(i, 1); })}>Delete</button>
                </div>
              </div>
            ))}

            <Field
              label="Link text under the paragraphs (leave empty to hide it)"
              value={data.about.linkLabel}
              onChange={(v) => edit((d) => { d.about.linkLabel = v; })}
            />
          </section>
        )}

        {/* ---------------- BRANDS ---------------- */}
        {tab === 'brands' && (
          <section className="admin-brands">
            <aside className="admin-panel admin-brand-list">
              <div className="admin-list-head">
                <h2>Brands</h2>
                <button type="button" className="admin-btn primary" onClick={addBrand} disabled={data.brands.length >= 60}>+ Add</button>
              </div>
              <ol>
                {data.brands.map((b, i) => (
                  <li key={b.slug + i} className={i === sel ? 'on' : ''}>
                    <button type="button" className="admin-brand-pick" onClick={() => setSel(i)}>
                      <span className="admin-dot" style={{ background: b.image ? `center / cover url(${b.image})` : b.cover }} />
                      {b.name}
                    </button>
                    <span className="admin-row tight">
                      <button type="button" aria-label={`Move ${b.name} up`} disabled={i === 0} onClick={() => { edit((d) => move(d.brands, i, i - 1)); setSel(i - 1); }}>↑</button>
                      <button type="button" aria-label={`Move ${b.name} down`} disabled={i === data.brands.length - 1} onClick={() => { edit((d) => move(d.brands, i, i + 1)); setSel(i + 1); }}>↓</button>
                    </span>
                  </li>
                ))}
              </ol>
              {data.brands.length === 0 && <p className="admin-muted">No brands yet. Press + Add.</p>}
              <p className="admin-muted">The order here is the order on the home page.</p>
            </aside>

            {brand ? (
              <div className="admin-panel admin-brand-form">
                <div className="admin-list-head">
                  <h2>{brand.name || 'Brand'}</h2>
                  <button
                    type="button"
                    className="admin-btn danger"
                    onClick={() => {
                      if (!confirm(`Delete "${brand.name}" and its gallery? You can still undo by reloading before you press Save.`)) return;
                      edit((d) => { d.brands.splice(sel, 1); });
                      setSel(Math.max(0, sel - 1));
                    }}
                  >
                    Delete brand
                  </button>
                </div>

                <div className="admin-two">
                  <Field
                    label="Name"
                    value={brand.name}
                    onChange={(v) =>
                      edit((d) => {
                        const b = d.brands[sel];
                        if (b.slug === slugify(b.name) || b.slug.startsWith('new-brand')) b.slug = slugify(v) || b.slug;
                        b.name = v;
                      })
                    }
                  />
                  <Field
                    label="Page address"
                    hint={`/brands/${brand.slug}. Changing it breaks old links to this brand.`}
                    value={brand.slug}
                    onChange={(v) => edit((d) => { d.brands[sel].slug = v.toLowerCase().replace(/[^a-z0-9-]/g, '-'); })}
                  />
                </div>

                <ImageField
                  label="Cover picture (home card)"
                  hint="Wide pictures (8:5) fit the card best. Also used on the brand page if a gallery item has no picture."
                  value={brand.image}
                  fallback={brand.cover}
                  onChange={(v) => edit((d) => { d.brands[sel].image = v; })}
                />

                <Field
                  label="Line under the name on the card"
                  hint="For example: Brand identity"
                  value={brand.discipline}
                  onChange={(v) => edit((d) => { d.brands[sel].discipline = v; })}
                />

                <div className="admin-field">
                  <span>Tags (which filter tabs this brand appears under)</span>
                  <div className="admin-checks">
                    {data.categories.map((c) => (
                      <label key={c.slug} className="admin-check">
                        <input
                          type="checkbox"
                          checked={brand.categories.includes(c.slug)}
                          onChange={(e) =>
                            edit((d) => {
                              const list = d.brands[sel].categories;
                              if (e.target.checked) list.push(c.slug);
                              else d.brands[sel].categories = list.filter((x) => x !== c.slug);
                            })
                          }
                        />
                        {c.name}
                      </label>
                    ))}
                    {data.categories.length === 0 && <small>No tags yet. Add some in the Tags section.</small>}
                  </div>
                </div>

                <h3>Brand page</h3>
                <Field label="Blue line under the name" value={brand.tagline} onChange={(v) => edit((d) => { d.brands[sel].tagline = v; })} />
                <Field label="Description" multiline rows={3} value={brand.summary} onChange={(v) => edit((d) => { d.brands[sel].summary = v; })} />
                <div className="admin-two">
                  <Field label="Client" value={brand.client} onChange={(v) => edit((d) => { d.brands[sel].client = v; })} />
                  <Field label="Scope" hint="For example: Design, film, social" value={brand.scope} onChange={(v) => edit((d) => { d.brands[sel].scope = v; })} />
                </div>

                <div className="admin-list-head">
                  <h3>Project gallery</h3>
                  <button
                    type="button"
                    className="admin-btn"
                    disabled={brand.gallery.length >= 40}
                    onClick={() =>
                      edit((d) => {
                        d.brands[sel].gallery.push({ title: 'New item', type: 'campaign', cover: DEFAULT_COVER, image: '', duration: '', link: '' });
                      })
                    }
                  >
                    + Add item
                  </button>
                </div>
                <p className="admin-muted">The first item is also the big picture at the top of the brand page. Tiles alternate wide and narrow in this order.</p>

                {brand.gallery.map((g: GalleryItem, i: number) => (
                  <div className="admin-item" key={i}>
                    <div className="admin-two">
                      <Field label="Title" value={g.title} onChange={(v) => edit((d) => { d.brands[sel].gallery[i].title = v; })} />
                      <label className="admin-field">
                        <span>Type</span>
                        <select value={g.type} onChange={(e) => edit((d) => { d.brands[sel].gallery[i].type = e.target.value as GalleryItem['type']; })}>
                          {galleryTypes.map((t) => (
                            <option key={t.slug} value={t.slug}>{t.name}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <ImageField
                      label="Picture"
                      value={g.image}
                      fallback={g.cover}
                      onChange={(v) => edit((d) => { d.brands[sel].gallery[i].image = v; })}
                    />
                    <div className="admin-two">
                      <Field
                        label="Link (optional)"
                        hint="Opens when the tile is clicked, for example a YouTube video."
                        placeholder="https://…"
                        value={g.link}
                        onChange={(v) => edit((d) => { d.brands[sel].gallery[i].link = v; })}
                      />
                      {g.type === 'video' && (
                        <Field
                          label="Video length"
                          placeholder="01:24"
                          value={g.duration}
                          onChange={(v) => edit((d) => { d.brands[sel].gallery[i].duration = v; })}
                        />
                      )}
                    </div>
                    <div className="admin-row">
                      <button type="button" className="admin-btn ghost" disabled={i === 0} onClick={() => edit((d) => move(d.brands[sel].gallery, i, i - 1))}>↑ Up</button>
                      <button type="button" className="admin-btn ghost" disabled={i === brand.gallery.length - 1} onClick={() => edit((d) => move(d.brands[sel].gallery, i, i + 1))}>↓ Down</button>
                      <button type="button" className="admin-btn danger" onClick={() => edit((d) => { d.brands[sel].gallery.splice(i, 1); })}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-panel"><p className="admin-muted">Select a brand on the left, or add a new one.</p></div>
            )}
          </section>
        )}

        {/* ---------------- TAGS ---------------- */}
        {tab === 'tags' && (
          <section className="admin-panel">
            <div className="admin-list-head">
              <h2>Tags</h2>
              <button type="button" className="admin-btn primary" onClick={addTag} disabled={data.categories.length >= 20}>+ Add tag</button>
            </div>
            <p className="admin-muted">
              These are the filter tabs next to the brands heading on the home page (the first tab, All, is always there). Choose
              which brands use each tag in the Brands section.
            </p>
            {data.categories.map((c, i) => (
              <div className="admin-item admin-tag-row" key={c.slug}>
                <Field label={`Tag ${i + 1}`} value={c.name} onChange={(v) => edit((d) => { d.categories[i].name = v; })} />
                <div className="admin-row">
                  <button type="button" className="admin-btn ghost" disabled={i === 0} onClick={() => edit((d) => move(d.categories, i, i - 1))}>← Earlier</button>
                  <button type="button" className="admin-btn ghost" disabled={i === data.categories.length - 1} onClick={() => edit((d) => move(d.categories, i, i + 1))}>Later →</button>
                  <button
                    type="button"
                    className="admin-btn danger"
                    onClick={() =>
                      edit((d) => {
                        const slug = d.categories[i].slug;
                        d.categories.splice(i, 1);
                        d.brands.forEach((b) => { b.categories = b.categories.filter((x) => x !== slug); });
                      })
                    }
                  >
                    Delete
                  </button>
                </div>
                <small>Used by {data.brands.filter((b) => b.categories.includes(c.slug)).length} brand(s)</small>
              </div>
            ))}
          </section>
        )}

        {/* ---------------- SETTINGS ---------------- */}
        {tab === 'settings' && (
          <section className="admin-panel">
            <h2>Site settings</h2>
            <Field label="Your name (top left of every page)" value={data.site.name} onChange={(v) => edit((d) => { d.site.name = v; })} />
            <Field
              label="Contact email"
              hint='"Get in touch" and "Let&apos;s talk" open an email to this address.'
              value={data.site.email}
              onChange={(v) => edit((d) => { d.site.email = v; })}
            />
            <Field label="Browser tab title" value={data.site.metaTitle} onChange={(v) => edit((d) => { d.site.metaTitle = v; })} />
            <Field
              label="Search result description"
              multiline
              rows={3}
              value={data.site.metaDescription}
              onChange={(v) => edit((d) => { d.site.metaDescription = v; })}
            />
          </section>
        )}
      </main>
      </div>
    </div>
  );
}
