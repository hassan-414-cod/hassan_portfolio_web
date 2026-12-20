import Navbar from '../components/Navbar';
import WorkGrid from '../components/WorkGrid';
import { ArrowUpRight } from '../components/Icons';

const EMAIL = 'hassanmahmood.4242@gmail.com';

export default function Home() {
  return (
    <div className="page-shell">
      {/* Hero: the top bar sits on top of it. Add a real picture later with the .hero background. */}
      <header className="home-hero">
        <Navbar />
        <div className="home-hero-copy">
          <h1 className="home-hero-title">
            I build brands
            <br />
            and digital products<span className="dot">.</span>
          </h1>
          <p className="home-hero-sub">
            I bring design, technology and production
            <br />
            together to help businesses grow.
          </p>
        </div>
      </header>

      <WorkGrid />

      <footer className="cta">
        <div className="cta-inner">
          <h2 className="cta-title">Have a project in mind?</h2>
          <a href={`mailto:${EMAIL}`} className="cta-link">
            Let&apos;s talk <ArrowUpRight size={20} />
          </a>
        </div>
      </footer>
    </div>
  );
}
