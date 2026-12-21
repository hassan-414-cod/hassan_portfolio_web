'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Enquiry } from '../../lib/enquiry';
import { phoneIntl } from '../../lib/enquiry';

/* The messages people sent from the contact form. They are saved when sent, so nothing here needs "Save changes". */
export default function Enquiries() {
  const [items, setItems] = useState<Enquiry[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/admin/enquiries', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 401 ? 'You were logged out. Log in again, then press Refresh.' : json.error || 'Could not load the messages.');
      setItems(json.enquiries);
    } catch (e: any) {
      setError(e?.message || 'Could not load the messages.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(e: Enquiry) {
    if (!confirm(`Delete the message from ${e.name}? This cannot be undone.`)) return;
    const res = await fetch('/api/admin/enquiries', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: e.id }),
    });
    if (res.ok) setItems((list) => (list ?? []).filter((x) => x.id !== e.id));
    else setError((await res.json().catch(() => ({}))).error || 'Could not delete.');
  }

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <section className="admin-panel">
      <div className="admin-list-head">
        <h2 style={{ margin: 0 }}>Enquiries{items ? ` (${items.length})` : ''}</h2>
        <button type="button" className="admin-btn" onClick={load} disabled={busy}>{busy ? 'Loading…' : 'Refresh'}</button>
      </div>
      <p className="admin-muted">Messages sent from the Contact page. They arrive here by themselves; nothing needs saving.</p>

      {error && <p className="admin-status error" role="alert">{error}</p>}
      {items && items.length === 0 && !error && <p className="admin-muted">No messages yet. When someone fills in the form, it will appear here.</p>}

      {(items ?? []).map((e) => (
        <article key={e.id} className="admin-item enq">
          <div className="admin-item-head">
            <strong>{e.name}{e.company ? ` · ${e.company}` : ''}</strong>
            <small className="enq-date">{fmt(e.createdAt)}</small>
            <button type="button" className="admin-btn danger small" onClick={() => remove(e)}>Delete</button>
          </div>

          <div className="enq-chips">
            {e.services.map((s) => <span key={s} className="enq-chip">{s}</span>)}
          </div>

          <p className="enq-message">{e.message}</p>

          <dl className="enq-meta">
            <div><dt>Email</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd></div>
            {e.phone && (
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={`tel:+${phoneIntl(e.phone)}`}>{e.phone}</a>
                  {' · '}
                  <a href={`https://wa.me/${phoneIntl(e.phone)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
                </dd>
              </div>
            )}
            <div><dt>Prefers</dt><dd>{e.contactPref}</dd></div>
            {e.budget && <div><dt>Budget</dt><dd>{e.budget}</dd></div>}
            {e.timeline && <div><dt>Timeline</dt><dd>{e.timeline}</dd></div>}
            {e.source && <div><dt>Found me via</dt><dd>{e.source}</dd></div>}
          </dl>
        </article>
      ))}
    </section>
  );
}
