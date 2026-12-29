'use client';

import { useState } from 'react';
import { galleryTypes, type GalleryItem, type GalleryType } from '../lib/content';
import { sized } from '../lib/img';

type Filter = 'all' | GalleryType;

/* "Project gallery": filter tabs and the mixed wide / narrow grid of tiles. */
export default function BrandGallery({ items }: { items: GalleryItem[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const shown = filter === 'all' ? items : items.filter((g) => g.type === filter);
  const tabs: { slug: Filter; name: string }[] = [{ slug: 'all', name: 'All' }, ...galleryTypes];

  return (
    <section className="gallery" aria-label="Project gallery">
      <div className="gallery-head">
        <h2 className="gallery-title">Project gallery</h2>
        <div className="tabs" role="group" aria-label="Filter the gallery">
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

      <div className="gallery-grid">
        {shown.map((g, i) => {
          const inner = (
            <>
              {g.type === 'video' && (
                <span className="tile-play" aria-hidden>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                </span>
              )}
              <figcaption className="tile-cap">
                <span>{g.title}</span>
                {g.duration && <span className="tile-time">{g.duration}</span>}
              </figcaption>
            </>
          );
          const style = { background: g.image ? `center top / cover no-repeat url(${sized(g.image, 1080)})` : g.cover };
          return g.link ? (
            <a key={i} className="tile tile-link" style={style} href={g.link} target="_blank" rel="noopener noreferrer">
              {inner}
            </a>
          ) : (
            <figure key={i} className="tile" style={style}>
              {inner}
            </figure>
          );
        })}
      </div>
    </section>
  );
}
