'use client';

import { useState } from 'react';
import Link from 'next/link';

/* Shared top bar for every page. Simple and flat, and not fixed: it scrolls away with the page. */
export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const close = () => setIsMenuOpen(false);

  return (
    <nav className="navbar">
      <Link href="/" className="logo" onClick={close}>
        <div className="logo-circle"></div>
        Hassan Mahmud
      </Link>
      <ul className={`nav-center ${isMenuOpen ? 'active' : ''}`}>
        <li><Link href="/" className="nav-link" onClick={close}>Home</Link></li>
        <li><Link href="/about" className="nav-link" onClick={close}>About</Link></li>
        <li><Link href="/#contact" className="nav-link" onClick={close}>Contact</Link></li>
      </ul>
      <div className="nav-action">
        <Link href="/#contact" className="btn-primary">Contact</Link>
      </div>
      <div className="hamburger" onClick={() => setIsMenuOpen(!isMenuOpen)}>
        <i className={`fas ${isMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
      </div>
    </nav>
  );
}
