import Link from 'next/link';
import SiteNav from '../components/SiteNav';

export const dynamic = 'force-dynamic'; // the top bar always shows the latest name and email

export default function NotFound() {
  return (
    <div className="page-shell">
      <SiteNav />
      <main className="brand-page">
        <Link href="/#work" className="back-link">&larr; Back home</Link>
        <h1 className="brand-name">Page not found</h1>
        <p className="brand-tagline">This page doesn&apos;t exist</p>
      </main>
    </div>
  );
}
