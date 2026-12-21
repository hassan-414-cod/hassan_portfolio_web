import SiteNav from '../../components/SiteNav';
import Lines from '../../components/Lines';
import ContactForm from '../../components/ContactForm';
import { getContent } from '../../lib/storage';
import { phoneIntl } from '../../lib/enquiry';

export const dynamic = 'force-dynamic'; // always shows what was last saved in /admin

export const metadata = { title: 'Contact', description: 'Tell me about your project and I will get back to you.' };

const icon = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export default async function Contact() {
  const { site, about } = await getContent();
  const intl = site.phone ? phoneIntl(site.phone) : '';

  return (
    <div className="page-shell">
      <SiteNav lined />

      <main className="cpage">
        <section className="cpage-intro" aria-label="Contact details">
          <p className="about-label">Get in touch</p>
          <h1 className="cpage-title">
            <Lines text={"Let's work\ntogether"} dot />
          </h1>
          <p className="cpage-lead">
            Have a project in mind, a brand to build or a tool your team needs? Fill in the form and tell me a little about it.
            I will reply personally.
          </p>

          <ul className="cpage-cards">
            <li>
              <a href={`mailto:${site.email}`} className="cpage-card">
                <svg {...icon}><path d="M3 6h18v12H3zM3 7l9 7 9-7" /></svg>
                <span><small>Email</small><strong>{site.email}</strong></span>
              </a>
            </li>
            {site.phone && (
              <>
                <li>
                  <a href={`tel:+${intl}`} className="cpage-card">
                    <svg {...icon}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg>
                    <span><small>Phone</small><strong>{site.phone}</strong></span>
                  </a>
                </li>
                <li>
                  <a href={`https://wa.me/${intl}`} target="_blank" rel="noopener noreferrer" className="cpage-card">
                    <svg {...icon}><path d="M4 20l1.3-4.2A8 8 0 118 19z" /><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-2z" /></svg>
                    <span><small>WhatsApp</small><strong>Message me on WhatsApp</strong></span>
                  </a>
                </li>
              </>
            )}
            {about.label && (
              <li>
                <div className="cpage-card static">
                  <svg {...icon}><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
                  <span><small>Based in</small><strong>{about.label}</strong></span>
                </div>
              </li>
            )}
          </ul>
        </section>

        <section aria-label="Enquiry form">
          <ContactForm email={site.email} phone={site.phone} />
        </section>
      </main>
    </div>
  );
}
