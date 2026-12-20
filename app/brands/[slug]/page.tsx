import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '../../../components/Navbar';
import BrandHero from '../../../components/BrandHero';
import BrandGallery from '../../../components/BrandGallery';
import { ArrowLeft, ArrowUpRight } from '../../../components/Icons';
import { brands } from '../../../data/brands';

export const dynamicParams = false;

export function generateStaticParams() {
  return brands.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = brands.find((b) => b.slug === slug);
  return { title: brand ? `${brand.name} - Hassan Mahmud` : 'Hassan Mahmud' };
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = brands.findIndex((b) => b.slug === slug);
  if (index === -1) notFound();

  const brand = brands[index];
  const next = brands[(index + 1) % brands.length];

  return (
    <div className="page-shell">
      <Navbar />

      <main className="brand-page">
        <div className="brand-top">
          <div className="brand-info">
            <Link href="/#work" className="back-link">
              <ArrowLeft size={18} /> All brands
            </Link>

            <h1 className="brand-name">{brand.name}</h1>
            <p className="brand-tagline">{brand.tagline}</p>
            <p className="brand-summary">{brand.summary}</p>

            <span className="brand-rule" aria-hidden />
            <dl className="brand-meta">
              <dt>Client</dt>
              <dd>{brand.client}</dd>
              <dt>Scope</dt>
              <dd>{brand.scope}</dd>
            </dl>
          </div>

          <BrandHero slides={brand.gallery} label={brand.name} />
        </div>

        <BrandGallery items={brand.gallery} />

        <div className="brand-foot">
          <Link href="/#work" className="back-link">
            <ArrowLeft size={18} /> All brands
          </Link>
          <Link href={`/brands/${next.slug}`} className="next-brand">
            <span className="next-label">Next brand</span>
            <span className="next-name">{next.name}</span>
            <ArrowUpRight size={18} />
          </Link>
        </div>
      </main>
    </div>
  );
}
