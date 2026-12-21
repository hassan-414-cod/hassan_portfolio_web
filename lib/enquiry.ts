/* The contact form: the choices people can pick, the checks applied to what they send, and phone-number helpers.
   Used by the form in the browser AND by the server, so both agree. */

export const SERVICES = [
  'Website design & development',
  'Brand identity & logo',
  'Online store (e-commerce)',
  'Custom dashboard or web app',
  'Video & content production',
  'Social media & marketing',
  'Something else',
] as const;

export const BUDGETS = ['Not sure yet', 'Under $500', '$500 – $1,500', '$1,500 – $5,000', '$5,000 or more'] as const;
export const TIMELINES = ['As soon as possible', 'Within a month', '1 – 3 months', 'Just exploring'] as const;
export const CONTACT_PREFS = ['Email', 'Phone call', 'WhatsApp'] as const;
export const SOURCES = ['Google search', 'Instagram', 'LinkedIn', 'Friend or colleague', 'Past client', 'Other'] as const;

export interface EnquiryInput {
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
}

export interface Enquiry extends EnquiryInput {
  id: string;
  createdAt: string; // ISO date
}

const LIMITS = { name: 80, email: 200, phone: 30, company: 100, message: 3000 };

function text(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '';
}

function oneOf<T extends readonly string[]>(v: unknown, list: T): string {
  return typeof v === 'string' && (list as readonly string[]).includes(v) ? v : '';
}

/** Cleans what the form sent. Throws a message a visitor can read. */
export function sanitizeEnquiry(raw: unknown): EnquiryInput {
  if (!raw || typeof raw !== 'object') throw new Error('Please fill in the form.');
  const r = raw as Record<string, unknown>;

  const name = text(r.name, LIMITS.name);
  if (!name) throw new Error('Please tell me your name.');

  const email = text(r.email, LIMITS.email);
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(email)) throw new Error('Please enter a valid email address so I can reply.');

  const phone = text(r.phone, LIMITS.phone).replace(/[^\d+()\-\s]/g, '');
  if (phone && phone.replace(/\D/g, '').length < 7) throw new Error('That phone number looks too short. Leave it empty or check it.');

  const services = (Array.isArray(r.services) ? r.services : [])
    .map((s) => oneOf(s, SERVICES))
    .filter((s, i, a) => s && a.indexOf(s) === i);
  if (services.length === 0) throw new Error('Please choose at least one service you need.');

  const message = text(r.message, LIMITS.message);
  if (message.length < 10) throw new Error('Please add a few details about your project (at least a sentence).');

  return {
    name,
    email,
    phone,
    company: text(r.company, LIMITS.company),
    services,
    budget: oneOf(r.budget, BUDGETS),
    timeline: oneOf(r.timeline, TIMELINES),
    contactPref: oneOf(r.contactPref, CONTACT_PREFS) || 'Email',
    source: oneOf(r.source, SOURCES),
    message,
  };
}

/** Digits with the country code and no plus sign, for tel: and WhatsApp links. A leading 0 is taken as Pakistan (+92). */
export function phoneIntl(phone: string): string {
  const d = phone.replace(/[^\d+]/g, '');
  if (d.startsWith('+')) return d.slice(1);
  if (d.startsWith('00')) return d.slice(2);
  if (d.startsWith('0')) return '92' + d.slice(1);
  return d;
}
