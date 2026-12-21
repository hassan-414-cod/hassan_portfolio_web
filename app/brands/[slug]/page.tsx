import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteNav from '../../../components/SiteNav';
import BrandHero from '../../../components/BrandHero';
import BrandGallery from '../../../components/BrandGallery';
import { ArrowLeft, ArrowUpRight } from '../../../components/Icons';
import { getContent } from '../../../lib/storage';

export const dynamic = 'force-dynamic'; // new brands added in /admin work right away

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { brands } = await getContent();
  const brand = brands.find((b) => b.slug === slug);
  // the site name is added after this by the layout
  return brand ? { title: brand.name } : {};
}

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { brands } = await getContent();
  const index = brands.findIndex((b) => b.slug === slug);
  if (index === -1) notFound();

  const brand = brands[index];
  const next = brands[(index + 1) % brands.length];

  // The big picture: one slide per gallery item. With no gallery, the brand's own cover is the only slide.
  const slides = brand.gallery.length
    ? brand.gallery.map((g) => ({ ...g, image: g.image || brand.image }))
    : [{ title: brand.name, type: 'campaign' as const, cover: brand.cover, image: brand.image, duration: '', link: '' }];

  return (
    <div className="page-shell">
      <SiteNav />

      <main className="brand-page">
        <div className="brand-top">
          <div className="brand-info">
            <Link href="/#work" className="back-link">
              <ArrowLeft size={18} /> All brands
            </Link>

            <h1 className="brand-name">{brand.name}</h1>
            {brand.tagline && <p className="brand-tagline">{brand.tagline}</p>}
            {brand.summary && <p className="brand-summary">{brand.summary}</p>}

            {brand.website && (
              <a className="back-link" href={brand.website} target="_blank" rel="noopener noreferrer">
                Visit website ↗
              </a>
            )}

            {(brand.client || brand.scope) && (
              <>
                <span className="brand-rule" aria-hidden />
                <dl className="brand-meta">
                  {brand.client && (<><dt>Client</dt><dd>{brand.client}</dd></>)}
                  {brand.scope && (<><dt>Scope</dt><dd>{brand.scope}</dd></>)}
                </dl>
              </>
            )}
          </div>

          <BrandHero slides={slides} label={brand.name} />
        </div>

        {brand.gallery.length > 0 && <BrandGallery items={brand.gallery} />}

        <div className="brand-foot">
          <Link href="/#work" className="back-link">
            <ArrowLeft size={18} /> All brands
          </Link>
          {next && next.slug !== brand.slug && (
            <Link href={`/brands/${next.slug}`} className="next-brand">
              <span className="next-label">Next brand</span>
              <span className="next-name">{next.name}</span>
              <ArrowUpRight size={18} />
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
