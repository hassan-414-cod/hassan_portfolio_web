'use client';

import { useEffect, useRef, useState } from 'react';
import { categories, type CategorySlug } from '../lib/categories';

export type CategoryFilter = 'all' | CategorySlug;

interface Props {
  value: CategoryFilter;
  onChange: (value: CategoryFilter) => void;
  counts: Record<CategoryFilter, number>; // how many brands match each option
}

export default function CategoryDropdown({ value, onChange, counts }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const options: { slug: CategoryFilter; name: string }[] = [
    { slug: 'all', name: 'All' },
    ...categories,
  ];
  const current = options.find((o) => o.slug === value)?.name ?? 'All';

  return (
    <div className={`dropdown ${open ? 'open' : ''}`} ref={ref}>
      <button
        type="button"
        className="dropdown-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="dropdown-label">Category</span>
        <span className="dropdown-current">{current}</span>
        <i className="fas fa-chevron-down caret"></i>
      </button>

      {open && (
        <ul className="dropdown-menu" role="listbox">
          {options.map((o) => (
            <li key={o.slug} role="option" aria-selected={o.slug === value}>
              <button
                type="button"
                className={o.slug === value ? 'selected' : ''}
                onClick={() => {
                  onChange(o.slug);
                  setOpen(false);
                }}
              >
                <span>{o.name}</span>
                <span className="dropdown-count">{counts[o.slug]}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
