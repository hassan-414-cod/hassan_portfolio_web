'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight } from './Icons';
import type { GalleryItem } from '../lib/content';
import { sized } from '../lib/img';

/* The big picture on a brand page, with the 01 / 04 arrows. Each slide is one gallery item. */
export default function BrandHero({ slides, label }: { slides: GalleryItem[]; label: string }) {
  const [i, setI] = useState(0);
  const total = slides.length;
  const pad = (n: number) => String(n).padStart(2, '0');
  const go = (d: number) => setI((i + d + total) % total);
  const s = slides[i];

  return (
    <div
      className="brand-hero"
      role="img"
      aria-label={`${label}: ${s.title}`}
      style={{ background: s.image ? `center top / cover no-repeat url(${sized(s.image, 1200)})` : s.cover }}
    >
      {total > 1 && (
        <div className="slider">
          <button type="button" className="slider-btn" aria-label="Previous picture" onClick={() => go(-1)}>
            <ArrowLeft size={16} />
          </button>
          <span className="slider-count">{pad(i + 1)} / {pad(total)}</span>
          <button type="button" className="slider-btn" aria-label="Next picture" onClick={() => go(1)}>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
