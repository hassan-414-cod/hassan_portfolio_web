import type { CategorySlug } from '../lib/categories';

export interface Brand {
  slug: string;              // the page it opens: /brands/<slug>
  name: string;
  categories: CategorySlug[]; // the kinds of work done for this brand. The home dropdown filters on this.
  bg: string;                // card color (placeholder until real logos or covers are added)
  fg: string;                // text color on that card
}

// PLACEHOLDER BRANDS. Replace these with your real clients: change the name, set the
// categories you did for them, and (later) add a logo or cover image.
export const brands: Brand[] = [
  { slug: 'brand-one',   name: 'Brand One',   categories: ['web', 'marketing', 'design'],         bg: '#101827', fg: '#ffffff' },
  { slug: 'brand-two',   name: 'Brand Two',   categories: ['video', 'marketing'],                 bg: '#f7e84f', fg: '#1a1815' },
  { slug: 'brand-three', name: 'Brand Three', categories: ['web', 'tools'],                       bg: '#ef5a24', fg: '#ffffff' },
  { slug: 'brand-four',  name: 'Brand Four',  categories: ['design', 'video'],                    bg: '#f5a30a', fg: '#1a1815' },
  { slug: 'brand-five',  name: 'Brand Five',  categories: ['web', 'marketing', 'video', 'design'], bg: '#2b6f5e', fg: '#ffffff' },
  { slug: 'brand-six',   name: 'Brand Six',   categories: ['tools', 'web'],                       bg: '#7a4b3a', fg: '#ffffff' },
];
