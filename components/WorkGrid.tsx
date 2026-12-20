'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from './Icons';
import { brands } from '../data/brands';
import { categories, type CategorySlug } from '../lib/categories';

type Filter = 'all' | CategorySlug;

/* "Brands I've worked with": heading, filter tabs and the grid of brand cards. */
export default function WorkGrid() {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = filter === 'all' ? brands : brands.filter((b) => b.categories.includes(filter));
  const tabs: { slug: Filter; name: string }[] = [{ slug: 'all', name: 'All' }, ...categories];

  return (
    <section className="work" id="work">
      <div className="work-head">
        <h2 className="work-title">
          Brands I&apos;ve worked with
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
              <div
                className="work-media"
                style={{ background: b.image ? `center / cover no-repeat url(${b.image})` : b.cover }}
              />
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
