'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from './Icons';
import { cardSlides, type Brand, type Category } from '../lib/content';
import { sized } from '../lib/img';

/* The picture on a brand card. With several cover pictures they fade through one after another;
   each card starts at a slightly different moment so the whole grid does not flip at once. */
function CardMedia({ brand }: { brand: Brand }) {
  const slides = cardSlides(brand);
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const offset = [...brand.slug].reduce((n, c) => n + c.charCodeAt(0), 0) % 1800;
    const start = setTimeout(() => {
      timer = setInterval(() => setAt((n) => n + 1), 3800);
    }, offset);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides.length, brand.slug]);

  if (slides.length === 0) return <div className="work-media" style={{ background: brand.cover }} />;
  if (slides.length === 1) {
    return <div className="work-media" style={{ background: `center top / cover no-repeat url(${sized(slides[0], 1080)})` }} />;
  }
  const current = at % slides.length;
  return (
    <div className="work-media work-slides">
      {slides.map((src, i) => (
        <div
          key={src}
          className={`work-slide${i === current ? ' on' : ''}`}
          style={{ backgroundImage: `url(${sized(src, 1080)})` }}
          aria-hidden
        />
      ))}
      <div className="work-dots" aria-hidden>
        {slides.map((src, i) => (
          <i key={src} className={i === current ? 'on' : undefined} />
        ))}
      </div>
    </div>
  );
}

/* "Brands I've worked with": heading, filter tabs and the grid of brand cards. */
export default function WorkGrid({ title, brands, categories }: { title: string; brands: Brand[]; categories: Category[] }) {
  const [filter, setFilter] = useState<string>('all');
  const shown = filter === 'all' ? brands : brands.filter((b) => b.categories.includes(filter));
  const tabs = [{ slug: 'all', name: 'All' }, ...categories];

  return (
    <section className="work" id="work">
      <div className="work-head">
        <h2 className="work-title">
          {title}
          <sup>{String(shown.length).padStart(2, '0')}</sup>
        </h2>
        <div className="tabs" role="group" aria-label="Filter brands by type of work">
          {tabs.map((t) => (
            <button
              key={t.slug}
              type="button"
              className={`tab ${filter === t.slug ? 'on' : ''}`}
              aria-pressed={filter === t.slug}
              onClick={() => setFilter(t.slug)}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="work-empty">No brands in this category yet.</p>
      ) : (
        <div className="work-grid">
          {shown.map((b) => (
            <Link key={b.slug} href={`/brands/${b.slug}`} className="work-card">
              <CardMedia brand={b} />
              <div className="work-foot">
                <div>
                  <h3 className="work-name">{b.name}</h3>
                  <p className="work-sub">{b.discipline}</p>
                </div>
                <ArrowUpRight size={22} className="work-arrow" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
