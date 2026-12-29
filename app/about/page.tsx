import Link from 'next/link';
import SiteNav from '../../components/SiteNav';
import Lines from '../../components/Lines';
import LampPhoto from '../../components/LampPhoto';
import { ArrowUpRight } from '../../components/Icons';
import { getContent } from '../../lib/storage';
import { sized } from '../../lib/img';

export const dynamic = 'force-dynamic'; // always shows what was last saved in /admin

export const metadata = { title: 'Me' };

export default async function About() {
  const { about } = await getContent();
  // only uploaded photos are resized; the built-in ones are already small
  const small = (src: string) => (src.startsWith('https://') ? sized(src, 1920) : src);

  return (
    <div className="page-shell">
      <SiteNav lined />

      <main className="about">
        <section className="about-text" aria-label="About me">
          {about.label && <p className="about-label">{about.label}</p>}
          <h1 className="about-title">
            <Lines text={about.title} dot />
          </h1>
          {about.role && <p className="about-role">{about.role}</p>}

          {about.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {about.linkLabel && (
            <Link href="/#work" className="about-link">
              {about.linkLabel} <ArrowUpRight size={20} />
            </Link>
          )}
        </section>

        {about.photo && about.photoColor ? (
          <section className="about-photo lamp" aria-label="Photo">
            <LampPhoto bw={small(about.photo)} color={small(about.photoColor)} lamp={small(about.photoLamp)} shadow={small(about.photoShadow)} alt={`Portrait of ${about.title.replace(/\s+/g, ' ')}`} />
          </section>
        ) : (
          <section
            className="about-photo"
            aria-label="Photo"
            style={about.photo ? { background: `center / cover no-repeat url(${small(about.photo)})` } : undefined}
          ></section>
        )}
      </main>

      {about.journeyTitle && about.journey.length > 0 && (
        <section className="journey" aria-label={about.journeyTitle}>
          <h2 className="journey-title">{about.journeyTitle}</h2>
          <ol className="journey-list">
            {about.journey.map((j, i) => (
              <li key={i} className="journey-item">
                <span className="journey-when">{j.when}</span>
                <div className="journey-card">
                  {j.title && <h3>{j.title}</h3>}
                  {j.text && <p>{j.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
