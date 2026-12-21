import type { CSSProperties } from 'react';
import Link from 'next/link';
import SiteNav from '../components/SiteNav';
import WorkGrid from '../components/WorkGrid';
import Lines from '../components/Lines';
import { ArrowUpRight } from '../components/Icons';
import { getContent } from '../lib/storage';

export const dynamic = 'force-dynamic'; // always shows what was last saved in /admin

export default async function Home() {
  const { home, brands, categories } = await getContent();
  // zoom and position chosen in /admin; the picture itself is shown in full
  const heroStyle = {
    '--hero-zoom': home.heroZoom / 100,
    '--hero-x': `${home.heroX}%`,
    '--hero-y': `${home.heroY}%`,
  } as CSSProperties;

  return (
    <div className="page-shell">
      <header className="home-hero" style={heroStyle}>
        {home.heroImage && (
          <div className="home-hero-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="home-hero-img" src={home.heroImage} alt="" fetchPriority="high" />
          </div>
        )}
        <SiteNav />
        <div className="home-hero-inner">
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
        </div>
      </header>

      <WorkGrid title={home.brandsTitle} brands={brands} categories={categories} />

      <footer className="cta">
        <div className="cta-inner">
          <h2 className="cta-title">{home.ctaTitle}</h2>
          <Link href="/contact" className="cta-link">
            {home.ctaLabel} <ArrowUpRight size={20} />
          </Link>
        </div>
      </footer>
    </div>
  );
}
