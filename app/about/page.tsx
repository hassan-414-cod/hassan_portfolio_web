import Link from 'next/link';
import SiteNav from '../../components/SiteNav';
import Lines from '../../components/Lines';
import LampPhoto from '../../components/LampPhoto';
import { ArrowUpRight } from '../../components/Icons';
import { getContent } from '../../lib/storage';

export const dynamic = 'force-dynamic'; // always shows what was last saved in /admin

export const metadata = { title: 'Me' };

export default async function About() {
  const { about } = await getContent();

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
            <LampPhoto bw={about.photo} color={about.photoColor} lamp={about.photoLamp} shadow={about.photoShadow} alt={`Portrait of ${about.title.replace(/\s+/g, ' ')}`} />
          </section>
        ) : (
          <section
            className="about-photo"
            aria-label="Photo"
            style={about.photo ? { background: `center / cover no-repeat url(${about.photo})` } : undefined}
          ></section>
        )}
      </main>
    </div>
  );
}
