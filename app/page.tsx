'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import ContactSection from '../components/ContactSection';
import CategoryDropdown, { type CategoryFilter } from '../components/CategoryDropdown';
import { brands } from '../data/brands';
import { categories, categoryName } from '../lib/categories';

export default function Home() {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  // Picking a category keeps only the brands that have that kind of work
  const shown = filter === 'all' ? brands : brands.filter((b) => b.categories.includes(filter));

  const counts = {
    all: brands.length,
    ...Object.fromEntries(
      categories.map((c) => [c.slug, brands.filter((b) => b.categories.includes(c.slug)).length]),
    ),
  } as Record<CategoryFilter, number>;

  return (
    <div className="page-shell">
      <Navbar />

      <main className="brands">
        <div className="brands-head">
          <div>
            <h1 className="brands-title">Brands I&apos;ve worked with</h1>
            <p className="brands-meta">
              {shown.length} {shown.length === 1 ? 'brand' : 'brands'}
              {filter !== 'all' && <> &middot; {categoryName(filter)} work</>}
            </p>
          </div>

          <CategoryDropdown value={filter} onChange={setFilter} counts={counts} />
        </div>

        {shown.length > 0 ? (
          <div className="brand-grid">
            {shown.map((b) => (
              <Link key={b.slug} href={`/brands/${b.slug}`} className="brand-card">
                <div className="brand-media" style={{ background: b.bg, color: b.fg }}>
                  <span>{b.name}</span>
                </div>
                <div className="brand-foot">
                  <span className="brand-name">{b.name}</span>
                  <span className="brand-tags">
                    {b.categories.map((c) => (
                      <span key={c} className={`brand-tag ${c === filter ? 'on' : ''}`}>
                        {categoryName(c)}
                      </span>
                    ))}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="brands-empty">No brands in this category yet.</p>
        )}
      </main>

      <ContactSection />
    </div>
  );
}
