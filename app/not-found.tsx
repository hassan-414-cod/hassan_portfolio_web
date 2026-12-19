import Link from 'next/link';
import Navbar from '../components/Navbar';

export default function NotFound() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="brand-page">
        <Link href="/" className="back-link">&larr; Back home</Link>
        <h1 className="brands-title">Page not found</h1>
        <p className="brands-meta">This page doesn&apos;t exist</p>
      </main>
    </div>
  );
}
