import type { CSSProperties } from 'react';
import SiteNav from '../components/SiteNav';
import WorkGrid from '../components/WorkGrid';
import Lines from '../components/Lines';
import { ArrowUpRight } from '../components/Icons';
import { getContent } from '../lib/storage';

export const dynamic = 'force-dynamic'; // always shows what was last saved in /admin

export default async function Home() {
  const { site, home, brands, categories } = await getContent();
  const heroStyle = home.heroImage ? ({ '--hero-image': `url('${home.heroImage}')` } as CSSProperties) : undefined;

  return (
    <div className="page-shell">
      <header className="home-hero" style={heroStyle}>
        <SiteNav />
        <div className="home-hero-copy">
          <h1 className="home-hero-title">
            <Lines text={home.heroTitle} dot />
          </h1>
          {home.heroSub && (
            <p className="home-hero-sub">
              <Lines text={home.heroSub} />
            </p>
          )}
        </div>
      </header>

      <WorkGrid title={home.brandsTitle} brands={brands} categories={categories} />

      <footer className="cta">
        <div className="cta-inner">
          <h2 className="cta-title">{home.ctaTitle}</h2>
          <a href={`mailto:${site.email}`} className="cta-link">
            {home.ctaLabel} <ArrowUpRight size={20} />
          </a>
        </div>
      </footer>
    </div>
  );
}
