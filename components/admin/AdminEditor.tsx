'use client';

import { useEffect, useState, type CSSProperties } from 'react';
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
import { Grip, SortableItem, SortableList, followIndex } from './Sortable';
import LayoutControls from './LayoutControls';
import Enquiries from './Enquiries';
import ProjectsPanel from './Projects';
import SiteVisuals from './SiteVisuals';
import { DEFAULT_LAYOUT, loadLayout, saveLayout, type LayoutPrefs } from './layoutPrefs';

type Tab = 'home' | 'me' | 'brands' | 'projects' | 'tags' | 'enquiries' | 'settings';
type Status = { kind: 'ok' | 'error' | 'busy'; text: string } | null;

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home page', icon: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
  { id: 'me', label: 'Me page', icon: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
  { id: 'brands', label: 'Brands', icon: 'M3 7h18v13H3zM8 7V4h8v3' },
  { id: 'projects', label: 'Projects', icon: 'M4 5h16v14H4zM10 9l5 3-5 3z' },
  { id: 'tags', label: 'Tags', icon: 'M3 12V3h9l9 9-9 9zM7.5 7.5h.01' },
  { id: 'enquiries', label: 'Enquiries', icon: 'M3 6h18v12H3zM3 7l9 7 9-7' },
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
  const [prefs, setPrefs] = useState<LayoutPrefs>(DEFAULT_LAYOUT); // how this screen is arranged (kept in this browser)
  const [prefsReady, setPrefsReady] = useState(false);
  const [customizing, setCustomizing] = useState(false); // layout editing mode
  const [newTag, setNewTag] = useState(''); // text typed into an "add a tag" box
  const [tagMsg, setTagMsg] = useState('');

  useEffect(() => {
    setPrefs(loadLayout());
    setPrefsReady(true);
  }, []);
  useEffect(() => {
    if (prefsReady) saveLayout(prefs);
  }, [prefs, prefsReady]);
  // text and button size: scale everything that is sized in rem, only while the admin is open
  useEffect(() => {
    document.documentElement.style.fontSize = `${(16 * prefs.scale) / 100}px`;
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [prefs.scale]);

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

  /** Adds a tag typed by you. Pass a brand index to tick it for that brand straight away. Returns true if added. */
  function addTagNamed(raw: string, tickForBrand?: number): boolean {
    const name = raw.trim().slice(0, 40);
    if (!name) return false;
    if (data.categories.length >= 20) {
      setTagMsg('You can have at most 20 tags.');
      return false;
    }
    let slug = slugify(name);
    if (!slug) {
      let n = data.categories.length + 1; // names with no Latin letters or digits still get a safe address
      while (data.categories.some((c) => c.slug === `tag-${n}`)) n++;
      slug = `tag-${n}`;
    }
    const clash = data.categories.find((c) => c.slug === slug || c.name.toLowerCase() === name.toLowerCase());
    if (clash) {
      setTagMsg(`There is already a tag called "${clash.name}".`);
      return false;
    }
    edit((d) => {
      d.categories.push({ slug, name });
      if (tickForBrand !== undefined && d.brands[tickForBrand]) d.brands[tickForBrand].categories.push(slug);
    });
    setTagMsg('');
    return true;
  }

  const orderedTabs = prefs.navOrder.map((id) => TABS.find((t) => t.id === id)!).filter(Boolean);
  const showFootItem = (id: string) => (id === 'logout' ? locked : id === 'save' ? !prefs.saveFloat : true);
  const footIds = prefs.footOrder.filter(showFootItem);

  function renderFoot(id: string) {
    if (id === 'save')
      return (
        <button type="button" className="admin-btn primary wide" onClick={save} disabled={!dirty || status?.kind === 'busy'}>
          Save changes
        </button>
      );
    if (id === 'view')
      return (
        <a className="admin-btn ghost wide" href="/" target="_blank" rel="noopener noreferrer">View site ↗</a>
      );
    return <button type="button" className="admin-btn ghost wide" onClick={logout}>Log out</button>;
  }

  function moveList(key: 'navOrder' | 'footOrder', ids: string[], from: number, to: number) {
    const next = [...ids];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    // keep hidden items (for example Log out when there is no login) where they were
    const hidden = prefs[key].filter((x) => !next.includes(x));
    setPrefs({ ...prefs, [key]: [...next, ...hidden] });
  }

  const appStyle = {
    '--side-w': `${prefs.sideWidth}px`,
    '--page-w': prefs.pageWidth === 0 ? 'none' : `${prefs.pageWidth}px`,
  } as CSSProperties;

  return (
    <div
      className={`admin-app${menu ? ' menu-open' : ''}${prefs.side === 'right' ? ' side-right' : ''}${customizing ? ' customizing' : ''}`}
      style={appStyle}
    >
      <aside className="admin-side" aria-label="Admin menu">
        <div className="admin-brand">
          <span className="admin-logo">HM</span>
          <div>
            <strong>Hassan Mahmud</strong>
            <small>Site admin</small>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Sections">
          {customizing ? (
            <SortableList ids={prefs.navOrder} onMove={(from, to) => moveList('navOrder', prefs.navOrder, from, to)}>
              {orderedTabs.map((t) => (
                <SortableItem key={t.id} id={t.id} className="admin-nav-row">
                  {(handle) => (
                    <>
                      <Grip handle={handle} label={`Drag ${t.label}`} />
                      <button
                        type="button"
                        className={tab === t.id ? 'on' : ''}
                        aria-current={tab === t.id ? 'page' : undefined}
                        onClick={() => { setTab(t.id); setMenu(false); }}
                      >
                        <Icon d={t.icon} />
                        <span>{t.label}</span>
                      </button>
                    </>
                  )}
                </SortableItem>
              ))}
            </SortableList>
          ) : (
            orderedTabs.map((t) => (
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
                {t.id === 'projects' && <em>{data.projects.length}</em>}
                      {t.id === 'tags' && <em>{data.categories.length}</em>}
              </button>
            ))
          )}
        </nav>

        <button type="button" className={`admin-customize${customizing ? ' on' : ''}`} onClick={() => { setCustomizing(!customizing); setMenu(false); }}>
          <Icon d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />
          <span>{customizing ? 'Finish customizing' : 'Customize layout'}</span>
        </button>

        <div className="admin-side-foot">
          {status ? (
            <p className={`admin-status ${status.kind}`} role="status">{status.text}</p>
          ) : (
            <p className="admin-status">{dirty ? 'You have unsaved changes' : 'All changes saved'}</p>
          )}
          {customizing ? (
            <SortableList ids={footIds} onMove={(from, to) => moveList('footOrder', footIds, from, to)}>
              {footIds.map((id) => (
                <SortableItem key={id} id={id} className="admin-foot-row">
                  {(handle) => (
                    <>
                      <Grip handle={handle} label="Drag this button" />
                      {renderFoot(id)}
                    </>
                  )}
                </SortableItem>
              ))}
            </SortableList>
          ) : (
            footIds.map((id) => <div key={id}>{renderFoot(id)}</div>)
          )}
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

        {customizing && <LayoutControls prefs={prefs} onChange={setPrefs} onDone={() => setCustomizing(false)} />}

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
            <Field
              label="Services section heading"
              value={data.home.servicesTitle}
              onChange={(v) => edit((d) => { d.home.servicesTitle = v; })}
            />
            <div className="admin-list-head">
              <span>Services (drag to reorder; delete them all to hide the section)</span>
              <button
                type="button"
                className="admin-btn"
                disabled={data.home.services.length >= 12}
                onClick={() => edit((d) => { d.home.services.push({ title: '', text: '' }); })}
              >
                + Add service
              </button>
            </div>
            <SortableList
              ids={data.home.services.map((_, i) => String(i))}
              onMove={(from, to) => edit((d) => move(d.home.services, from, to))}
            >
              {data.home.services.map((s, i) => (
                <SortableItem key={i} id={String(i)} className="admin-item">
                  {(handle) => (
                    <>
                      <div className="admin-item-head">
                        <Grip handle={handle} label={`Drag service ${i + 1}`} />
                        <span className="admin-num">{i + 1}</span>
                        <strong>{s.title || `Service ${i + 1}`}</strong>
                        <button type="button" className="admin-btn danger small" onClick={() => edit((d) => { d.home.services.splice(i, 1); })}>Delete</button>
                      </div>
                      <Field label="Name" value={s.title} onChange={(v) => edit((d) => { d.home.services[i].title = v; })} />
                      <Field label="One line about it" multiline rows={2} value={s.text} onChange={(v) => edit((d) => { d.home.services[i].text = v; })} />
                    </>
                  )}
                </SortableItem>
              ))}
            </SortableList>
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
              label="Your photo (black and white, shown by default)"
              hint="Shown in the rounded panel on the right. A portrait (4:5) fits best."
              value={data.about.photo}
              onChange={(v) => edit((d) => { d.about.photo = v; })}
            />
            <ImageField
              label="Colour version of the photo (optional)"
              hint="Same photo, same size and pose, in colour. It shows through wherever the swinging lamp's light falls. Leave empty for a plain photo."
              value={data.about.photoColor}
              onChange={(v) => edit((d) => { d.about.photoColor = v; })}
            />
            <ImageField
              label="Swinging lamp (optional)"
              hint="A picture of the lamp with a transparent background, hung from the top edge. It only works with the lamp pictures that come with the site; if you use your own photos, press Remove."
              value={data.about.photoLamp}
              onChange={(v) => edit((d) => { d.about.photoLamp = v; })}
            />
            <ImageField
              label="Floor shadow (optional)"
              hint="A special sheet: the floor shadow (black with transparency) in its top half, and the shoes and chair legs that must stay still in its bottom half. It slides against the lamp's swing. Press Remove if you use your own photos."
              value={data.about.photoShadow}
              onChange={(v) => edit((d) => { d.about.photoShadow = v; })}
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
            <SortableList
              ids={data.about.paragraphs.map((_, i) => String(i))}
              onMove={(from, to) => edit((d) => move(d.about.paragraphs, from, to))}
            >
              {data.about.paragraphs.map((p, i) => (
                <SortableItem key={i} id={String(i)} className="admin-item">
                  {(handle) => (
                    <>
                      <div className="admin-item-head">
                        <Grip handle={handle} label={`Drag paragraph ${i + 1}`} />
                        <span className="admin-num">{i + 1}</span>
                        <strong>Paragraph {i + 1}</strong>
                        <button type="button" className="admin-btn danger small" onClick={() => edit((d) => { d.about.paragraphs.splice(i, 1); })}>Delete</button>
                      </div>
                      <Field
                        label="Text"
                        multiline
                        rows={4}
                        value={p}
                        onChange={(v) => edit((d) => { d.about.paragraphs[i] = v; })}
                      />
                    </>
                  )}
                </SortableItem>
              ))}
            </SortableList>

            <Field
              label="Link text under the paragraphs (leave empty to hide it)"
              value={data.about.linkLabel}
              onChange={(v) => edit((d) => { d.about.linkLabel = v; })}
            />

            <Field
              label="Journey section heading (leave empty to hide the whole section)"
              value={data.about.journeyTitle}
              onChange={(v) => edit((d) => { d.about.journeyTitle = v; })}
            />
            <div className="admin-list-head">
              <span>Journey milestones (drag to reorder)</span>
              <button
                type="button"
                className="admin-btn"
                disabled={data.about.journey.length >= 20}
                onClick={() => edit((d) => { d.about.journey.push({ when: '', title: '', text: '' }); })}
              >
                + Add milestone
              </button>
            </div>
            <SortableList
              ids={data.about.journey.map((_, i) => String(i))}
              onMove={(from, to) => edit((d) => move(d.about.journey, from, to))}
            >
              {data.about.journey.map((j, i) => (
                <SortableItem key={i} id={String(i)} className="admin-item">
                  {(handle) => (
                    <>
                      <div className="admin-item-head">
                        <Grip handle={handle} label={`Drag milestone ${i + 1}`} />
                        <span className="admin-num">{i + 1}</span>
                        <strong>{j.title || `Milestone ${i + 1}`}</strong>
                        <button type="button" className="admin-btn danger small" onClick={() => edit((d) => { d.about.journey.splice(i, 1); })}>Delete</button>
                      </div>
                      <Field
                        label="When (a year or a phase, e.g. 2021 or Today)"
                        value={j.when}
                        onChange={(v) => edit((d) => { d.about.journey[i].when = v; })}
                      />
                      <Field
                        label="Title"
                        value={j.title}
                        onChange={(v) => edit((d) => { d.about.journey[i].title = v; })}
                      />
                      <Field
                        label="Text"
                        multiline
                        rows={3}
                        value={j.text}
                        onChange={(v) => edit((d) => { d.about.journey[i].text = v; })}
                      />
                    </>
                  )}
                </SortableItem>
              ))}
            </SortableList>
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
              <SortableList
                ids={data.brands.map((_, i) => String(i))}
                onMove={(from, to) => {
                  edit((d) => move(d.brands, from, to));
                  setSel((cur) => followIndex(cur, from, to));
                }}
              >
                <ol>
                  {data.brands.map((b, i) => (
                    <SortableItem key={i} id={String(i)} as="li" className={i === sel ? 'on' : ''}>
                      {(handle) => (
                        <>
                          <Grip handle={handle} label={`Drag ${b.name} to change its number`} />
                          <span className="admin-num" title="Position on the home page">{i + 1}</span>
                          <button type="button" className="admin-brand-pick" onClick={() => setSel(i)}>
                            <span className="admin-dot" style={{ background: b.image ? `center / cover url(${b.image})` : b.cover }} />
                            {b.name}
                          </button>
                        </>
                      )}
                    </SortableItem>
                  ))}
                </ol>
              </SortableList>
              {data.brands.length === 0 && <p className="admin-muted">No brands yet. Press + Add.</p>}
              <p className="admin-muted">Drag a brand by its grip (⋮⋮) to change its number. The numbers are the order on the home page.</p>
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

                <SiteVisuals
                  key={brand.slug + sel}
                  website={brand.website || ''}
                  cover={brand.image}
                  covers={brand.covers || []}
                  onCovers={(list) => edit((d) => { d.brands[sel].covers = list; })}
                  onWebsite={(v) => edit((d) => { d.brands[sel].website = v; })}
                  onCover={(url) => edit((d) => { d.brands[sel].image = url; })}
                  onAddToGallery={(url, title) =>
                    edit((d) => {
                      const g = d.brands[sel].gallery;
                      if (g.length < 40) g.push({ title: title.slice(0, 80) || 'Untitled', type: 'campaign', cover: d.brands[sel].cover, image: url, duration: '', link: '' });
                    })
                  }
                />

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
                    {data.categories.length === 0 && <small>No tags yet. Type one below.</small>}
                  </div>
                  <form
                    className="admin-addtag"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (addTagNamed(newTag, sel)) setNewTag('');
                    }}
                  >
                    <input
                      type="text"
                      value={newTag}
                      maxLength={40}
                      placeholder="Type your own tag, for example Photography"
                      aria-label="New tag name"
                      onChange={(e) => { setNewTag(e.target.value); setTagMsg(''); }}
                    />
                    <button type="submit" className="admin-btn" disabled={!newTag.trim()}>+ Add tag</button>
                  </form>
                  {tagMsg && <p className="admin-error" role="alert">{tagMsg}</p>}
                  <small>A tag you add here is ticked for this brand and becomes a filter tab on the home page.</small>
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
                <p className="admin-muted">Drag an item by its grip (⋮⋮) to change its number. Number 1 is also the big picture at the top of the brand page. Tiles alternate wide and narrow in this order.</p>

                <SortableList
                  ids={brand.gallery.map((_, i) => String(i))}
                  onMove={(from, to) => edit((d) => move(d.brands[sel].gallery, from, to))}
                >
                  {brand.gallery.map((g: GalleryItem, i: number) => (
                    <SortableItem key={`${sel}-${i}`} id={String(i)} className="admin-item">
                      {(handle) => (
                        <>
                          <div className="admin-item-head">
                            <Grip handle={handle} label={`Drag item ${i + 1}`} />
                            <span className="admin-num">{i + 1}</span>
                            <strong>{g.title || 'Untitled'}</strong>
                            <button type="button" className="admin-btn danger small" onClick={() => edit((d) => { d.brands[sel].gallery.splice(i, 1); })}>Delete</button>
                          </div>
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
                        </>
                      )}
                    </SortableItem>
                  ))}
                </SortableList>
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
            </div>
            <p className="admin-muted">
              These are the filter tabs next to the brands heading on the home page (the first tab, All, is always there). Type any
              tag you like, then choose which brands use it in the Brands section.
            </p>
            <form
              className="admin-addtag big"
              onSubmit={(e) => {
                e.preventDefault();
                if (addTagNamed(newTag)) setNewTag('');
              }}
            >
              <input
                type="text"
                value={newTag}
                maxLength={40}
                placeholder="Type a new tag name, then press Enter"
                aria-label="New tag name"
                onChange={(e) => { setNewTag(e.target.value); setTagMsg(''); }}
              />
              <button type="submit" className="admin-btn primary" disabled={!newTag.trim() || data.categories.length >= 20}>+ Add tag</button>
            </form>
            {tagMsg && <p className="admin-error" role="alert">{tagMsg}</p>}

            <SortableList
              ids={data.categories.map((_, i) => String(i))}
              onMove={(from, to) => edit((d) => move(d.categories, from, to))}
            >
              {data.categories.map((c, i) => (
                <SortableItem key={c.slug} id={String(i)} className="admin-item admin-tag-row">
                  {(handle) => (
                    <div className="admin-tag-line">
                      <Grip handle={handle} label={`Drag ${c.name}`} />
                      <span className="admin-num">{i + 1}</span>
                      <input
                        type="text"
                        className="admin-tag-input"
                        aria-label={`Tag ${i + 1} name`}
                        value={c.name}
                        onChange={(e) => edit((d) => { d.categories[i].name = e.target.value; })}
                      />
                      <small>
                        Used by {data.brands.filter((b) => b.categories.includes(c.slug)).length} brand(s),{' '}
                        {data.projects.filter((p) => p.categories.includes(c.slug)).length} project(s)
                      </small>
                      <button
                        type="button"
                        className="admin-btn danger small"
                        onClick={() =>
                          edit((d) => {
                            const slug = d.categories[i].slug;
                            d.categories.splice(i, 1);
                            d.brands.forEach((b) => { b.categories = b.categories.filter((x) => x !== slug); });
                            d.projects.forEach((p) => { p.categories = p.categories.filter((x) => x !== slug); });
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </SortableItem>
              ))}
            </SortableList>
            <p className="admin-muted">Drag a tag by its grip (⋮⋮) to change the order of the filter tabs.</p>
          </section>
        )}

        {/* ---------------- PROJECTS ---------------- */}
        {tab === 'projects' && <ProjectsPanel data={data} edit={edit} mode={mode} addTag={(n) => addTagNamed(n)} />}

        {/* ---------------- ENQUIRIES ---------------- */}
        {tab === 'enquiries' && <Enquiries />}

        {/* ---------------- SETTINGS ---------------- */}
        {tab === 'settings' && (
          <section className="admin-panel">
            <h2>Site settings</h2>
            <Field label="Your name (top left of every page)" value={data.site.name} onChange={(v) => edit((d) => { d.site.name = v; })} />
            <Field
              label="Contact email"
              hint="Shown on the Contact page, which the Get in touch buttons open."
              value={data.site.email}
              onChange={(v) => edit((d) => { d.site.email = v; })}
            />
            <Field
              label="Phone number"
              hint="Shown on the Contact page with call and WhatsApp buttons. A number starting with 0 is treated as Pakistan (+92). Leave empty to hide it."
              value={data.site.phone}
              onChange={(v) => edit((d) => { d.site.phone = v; })}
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

      {prefs.saveFloat && (
        <div className="admin-float-save">
          {status ? (
            <span className={`admin-status ${status.kind}`} role="status">{status.text}</span>
          ) : (
            dirty && <span className="admin-status">Unsaved changes</span>
          )}
          <button type="button" className="admin-btn primary" onClick={save} disabled={!dirty || status?.kind === 'busy'}>
            Save changes
          </button>
        </div>
      )}
    </div>
  );
}
