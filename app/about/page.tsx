import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { ArrowUpRight } from '../../components/Icons';

export const metadata = { title: 'Me - Hassan Mahmud' };

export default function About() {
  return (
    <div className="page-shell">
      <Navbar lined />

      <main className="about">
        {/* LEFT: who I am (edit the words here) */}
        <section className="about-text" aria-label="About me">
          <p className="about-label">Lahore, Pakistan</p>
          <h1 className="about-title">
            Hassan
            <br />
            Mahmud<span className="dot">.</span>
          </h1>
          <p className="about-role">Creative developer &amp; brand designer</p>

          <p>
            I help businesses build a brand from the ground up. I design visual identities, develop websites
            and produce content for campaigns.
          </p>
          <p>
            I also build the tools behind the scenes, from online stores to custom dashboards that help teams
            manage their work.
          </p>

          <Link href="/#work" className="about-link">
            View my work <ArrowUpRight size={20} />
          </Link>
        </section>

        {/* RIGHT: reserved for your photo (add it here later) */}
        <section className="about-photo" aria-label="Photo of Hassan"></section>
      </main>
    </div>
  );
}
