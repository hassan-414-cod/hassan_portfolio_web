'use client';

import { useRef, useState, type FormEvent } from 'react';
import { BUDGETS, CONTACT_PREFS, SERVICES, SOURCES, TIMELINES } from '../lib/enquiry';

type Form = {
  name: string;
  email: string;
  phone: string;
  company: string;
  services: string[];
  budget: string;
  timeline: string;
  contactPref: string;
  source: string;
  message: string;
  website: string; // hidden trap for bots: people never see or fill it
};

const EMPTY: Form = {
  name: '', email: '', phone: '', company: '', services: [], budget: '', timeline: '', contactPref: 'Email', source: '', message: '', website: '',
};

export default function ContactForm({ email, phone }: { email: string; phone: string }) {
  const [f, setF] = useState<Form>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const startedAt = useRef(Date.now());

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const toggleService = (s: string) =>
    setF((p) => ({ ...p, services: p.services.includes(s) ? p.services.filter((x) => x !== s) : [...p.services, s] }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (f.services.length === 0) {
      setError('Please choose at least one service you need.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, startedAt: startedAt.current }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Something went wrong. Please try again.');
        return;
      }
      setSent(true);
    } catch {
      setError('Could not reach the server. Check your connection and try again, or email me directly.');
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="cform done" role="status">
        <span className="cform-check" aria-hidden>✓</span>
        <h2>Thank you, {f.name.split(' ')[0] || 'friend'}.</h2>
        <p>
          Your message is with me. I will get back to you by <strong>{f.contactPref.toLowerCase()}</strong> as soon as I can.
        </p>
        <p className="cform-muted">
          In a hurry? Email <a href={`mailto:${email}`}>{email}</a>
          {phone && <> or call <a href={`tel:+${phone.replace(/\D/g, '')}`}>{phone}</a></>}.
        </p>
        <button
          type="button"
          className="cform-again"
          onClick={() => { setF(EMPTY); setSent(false); startedAt.current = Date.now(); }}
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="cform" onSubmit={submit} noValidate={false}>
      <h2 className="cform-title">Tell me about your project</h2>

      <div className="cform-row">
        <label className="cform-field">
          <span>Your name <b>*</b></span>
          <input type="text" name="name" autoComplete="name" required maxLength={80} value={f.name} onChange={(e) => set('name', e.target.value)} />
        </label>
        <label className="cform-field">
          <span>Email <b>*</b></span>
          <input type="email" name="email" autoComplete="email" required maxLength={200} value={f.email} onChange={(e) => set('email', e.target.value)} />
        </label>
      </div>

      <div className="cform-row">
        <label className="cform-field">
          <span>Phone / WhatsApp</span>
          <input type="tel" name="phone" autoComplete="tel" maxLength={30} placeholder="Optional" value={f.phone} onChange={(e) => set('phone', e.target.value)} />
        </label>
        <label className="cform-field">
          <span>Business or company</span>
          <input type="text" name="company" autoComplete="organization" maxLength={100} placeholder="Optional" value={f.company} onChange={(e) => set('company', e.target.value)} />
        </label>
      </div>

      <fieldset className="cform-field cform-group">
        <legend>Service required <b>*</b> <small>(choose one or more)</small></legend>
        <div className="cform-chips">
          {SERVICES.map((s) => (
            <label key={s} className={`cform-chip ${f.services.includes(s) ? 'on' : ''}`}>
              <input type="checkbox" checked={f.services.includes(s)} onChange={() => toggleService(s)} />
              {s}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="cform-row">
        <label className="cform-field">
          <span>Budget</span>
          <select name="budget" value={f.budget} onChange={(e) => set('budget', e.target.value)}>
            <option value="">Select a range</option>
            {BUDGETS.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <label className="cform-field">
          <span>When do you need it?</span>
          <select name="timeline" value={f.timeline} onChange={(e) => set('timeline', e.target.value)}>
            <option value="">Select a timeline</option>
            {TIMELINES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>

      <label className="cform-field">
        <span>Project details &amp; additional notes <b>*</b></span>
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={3000}
          rows={6}
          placeholder="What are you building, who is it for, and anything else I should know?"
          value={f.message}
          onChange={(e) => set('message', e.target.value)}
        />
      </label>

      <div className="cform-row">
        <fieldset className="cform-field cform-group">
          <legend>Best way to reach you</legend>
          <div className="cform-chips">
            {CONTACT_PREFS.map((c) => (
              <label key={c} className={`cform-chip ${f.contactPref === c ? 'on' : ''}`}>
                <input type="radio" name="contactPref" checked={f.contactPref === c} onChange={() => set('contactPref', c)} />
                {c}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="cform-field">
          <span>How did you find me?</span>
          <select name="source" value={f.source} onChange={(e) => set('source', e.target.value)}>
            <option value="">Select one</option>
            {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      {/* trap for bots; hidden from people and from screen readers */}
      <div className="cform-trap" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set('website', e.target.value)} />
        </label>
      </div>

      {error && <p className="cform-error" role="alert">{error}</p>}

      <button type="submit" className="cform-submit" disabled={busy}>
        {busy ? 'Sending…' : 'Send message'}
        {!busy && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M7 17L17 7M8 7h9v9" />
          </svg>
        )}
      </button>
      <p className="cform-muted">I reply to every message. Your details are only used to answer you.</p>
    </form>
  );
}
