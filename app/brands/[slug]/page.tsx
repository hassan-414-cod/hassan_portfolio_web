import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '../../../components/Navbar';
import { brands } from '../../../data/brands';
import { categoryName } from '../../../lib/categories';

// One page per brand in data/brands.ts. Unknown addresses show the 404 page.
export const dynamicParams = false;

export function generateStaticParams() {
  return brands.map((b) => ({ slug: b.slug }));
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = brands.find((b) => b.slug === slug);
  if (!brand) notFound();

  return (
    <div className="page-shell">
      <Navbar />

      <main className="brand-page">
        <Link href="/" className="back-link">&larr; All brands</Link>

        <h1 className="brands-title">{brand.name}</h1>
        <p className="brand-tags">
          {brand.categories.map((c) => (
            <span key={c} className="brand-tag">{categoryName(c)}</span>
          ))}
        </p>

        {/* EMPTY ON PURPOSE: the project story goes here later
            (what was done for this brand, and how it scaled). */}
        <section className="brand-empty" aria-label={`${brand.name} project details`}>
          Project details coming soon
        </section>
      </main>
    </div>
  );
}
