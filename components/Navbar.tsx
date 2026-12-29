'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Monogram } from './Icons';

/* Shared top bar for every page. Flat, and not fixed: it scrolls away with the page.
   `lined` adds the thin line under it (used on the Me page). */
export default function Navbar({ name, lined = false, services = true }: { name: string; lined?: boolean; services?: boolean }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const close = () => setIsMenuOpen(false);
  const onMe = pathname === '/about';
  const onProjects = pathname === '/projects';

  return (
    <nav className={`navbar ${lined ? 'lined' : ''}`}>
      <Link href="/" className="logo" onClick={close}>
        <Monogram />
        <span>{name}</span>
      </Link>
      <ul className={`nav-center ${isMenuOpen ? 'active' : ''}`}>
        <li>
          <Link href="/projects" className={`nav-link ${onProjects ? 'current' : ''}`} aria-current={onProjects ? 'page' : undefined} onClick={close}>
            Projects
          </Link>
        </li>
        {services && <li><Link href="/#services" className="nav-link" onClick={close}>Services</Link></li>}
        <li>
          <Link href="/about" className={`nav-link ${onMe ? 'current' : ''}`} aria-current={onMe ? 'page' : undefined} onClick={close}>
            Me
          </Link>
        </li>
        <li className="mobile-only">
          <Link href="/contact" className="nav-link" onClick={close}>Get in touch</Link>
        </li>
      </ul>
      <div className="nav-action">
        <Link href="/contact" className="btn-outline">
          Get in touch <ArrowUpRight size={15} />
        </Link>
      </div>
      <button
        type="button"
        className="hamburger"
        aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen(!isMenuOpen)}
      >
        <i className={`fas ${isMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
      </button>
    </nav>
  );
}
