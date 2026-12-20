import type { CategorySlug } from '../lib/categories';

// The tabs in the "Project gallery" on each brand page.
export type GalleryType = 'campaign' | 'video' | 'photography';

export const galleryTypes: { slug: GalleryType; name: string }[] = [
  { slug: 'campaign', name: 'Campaign' },
  { slug: 'video', name: 'Video' },
  { slug: 'photography', name: 'Photography' },
];

export interface GalleryItem {
  title: string;
  type: GalleryType;
  cover: string;      // placeholder background (any CSS background)
  image?: string;     // real picture: put a path like '/brands/wfi/film.jpg' (file in /public) and it replaces the cover
  duration?: string;  // shown on video tiles, e.g. '01:24'
}

export interface Brand {
  slug: string;               // the page it opens: /brands/<slug>
  name: string;
  discipline: string;         // the grey line under the name on the home card
  categories: CategorySlug[]; // which filter tabs this brand appears under on the home page
  cover: string;              // placeholder background for the home card and the brand page hero
  image?: string;             // real cover picture (file in /public) replaces the placeholder
  tagline: string;            // blue line under the name on the brand page
  summary: string;            // short paragraph on the brand page
  client: string;
  scope: string;
  gallery: GalleryItem[];
}

const grad = (a: string, b: string, deg = 135) => `linear-gradient(${deg}deg, ${a}, ${b})`;

// The brand names and wording come from your design. Only WFI Tours has a written story so far;
// the others have placeholder text. Replace the covers with real pictures later (see `image`).
export const brands: Brand[] = [
  {
    slug: 'wfi-tours',
    name: 'WFI Tours',
    discipline: 'Travel campaigns',
    categories: ['production', 'branding'],
    cover: grad('#e58b66', '#2d4a80', 200),
    tagline: 'Winter in Kalam',
    summary: 'A winter travel campaign built around the journey from Lahore to Kalam.',
    client: 'WFI Tours',
    scope: 'Design, film, social',
    gallery: [
      { title: 'Campaign film', type: 'video', duration: '01:24', cover: grad('#e0a36b', '#24457a', 160) },
      { title: 'Social launch', type: 'campaign', cover: grad('#5da0e6', '#1c3560', 180) },
      { title: 'Travel guide', type: 'campaign', cover: grad('#2a3d5e', '#16233c', 150) },
      { title: 'Winter nights', type: 'photography', cover: grad('#c8683a', '#1c2f52', 170) },
    ],
  },
  {
    slug: 'grain-and-gain',
    name: 'Grain & Gain',
    discipline: 'Brand identity',
    categories: ['branding'],
    cover: grad('#d9c7a0', '#6b7a3a', 150),
    tagline: 'Artisan bread, honestly made',
    summary: 'Project story coming soon.',
    client: 'Grain & Gain',
    scope: 'Brand identity',
    gallery: [
      { title: 'Project one', type: 'campaign', cover: grad('#d9c7a0', '#6b7a3a', 150) },
      { title: 'Project two', type: 'photography', cover: grad('#8a9a4a', '#3d4a1e', 150) },
      { title: 'Project three', type: 'photography', cover: grad('#c9b48a', '#5a4a2a', 150) },
      { title: 'Project four', type: 'campaign', cover: grad('#6b7a3a', '#2c3516', 150) },
    ],
  },
  {
    slug: 'batura',
    name: 'Batura',
    discipline: 'Web development',
    categories: ['development'],
    cover: grad('#b9c3d1', '#34506f', 160),
    tagline: 'Shipping without limits',
    summary: 'Project story coming soon.',
    client: 'Batura',
    scope: 'Web development',
    gallery: [
      { title: 'Project one', type: 'campaign', cover: grad('#b9c3d1', '#34506f', 160) },
      { title: 'Project two', type: 'campaign', cover: grad('#6f89a8', '#1d3350', 160) },
      { title: 'Project three', type: 'photography', cover: grad('#9fb0c4', '#2a4361', 160) },
      { title: 'Project four', type: 'video', duration: '00:45', cover: grad('#4a6584', '#15263d', 160) },
    ],
  },
  {
    slug: 'threadgaff',
    name: 'Threadgaff',
    discipline: 'Creative direction',
    categories: ['branding', 'production'],
    cover: grad('#f07a30', '#8c3a14', 140),
    tagline: 'Fashion, directed',
    summary: 'Project story coming soon.',
    client: 'Threadgaff',
    scope: 'Creative direction',
    gallery: [
      { title: 'Project one', type: 'photography', cover: grad('#f07a30', '#8c3a14', 140) },
      { title: 'Project two', type: 'video', duration: '00:58', cover: grad('#d4601f', '#5c2410', 140) },
      { title: 'Project three', type: 'campaign', cover: grad('#f2924f', '#a24818', 140) },
      { title: 'Project four', type: 'photography', cover: grad('#b9511b', '#3e1a0c', 140) },
    ],
  },
  {
    slug: 'ai-media',
    name: 'AI Media',
    discipline: 'Product design',
    categories: ['development', 'branding'],
    cover: grad('#7a3fe0', '#1d1040', 150),
    tagline: 'Create. Edit. Publish.',
    summary: 'Project story coming soon.',
    client: 'AI Media',
    scope: 'Product design',
    gallery: [
      { title: 'Project one', type: 'campaign', cover: grad('#7a3fe0', '#1d1040', 150) },
      { title: 'Project two', type: 'campaign', cover: grad('#5a2db0', '#150b30', 150) },
      { title: 'Project three', type: 'video', duration: '01:10', cover: grad('#8d5cf0', '#26145a', 150) },
      { title: 'Project four', type: 'photography', cover: grad('#4a2490', '#100826', 150) },
    ],
  },
  {
    slug: 'al-buraq',
    name: 'Al Buraq',
    discipline: 'Growth marketing',
    categories: ['growth'],
    cover: grad('#f0a050', '#33466e', 200),
    tagline: 'Growth that travels',
    summary: 'Project story coming soon.',
    client: 'Al Buraq',
    scope: 'Growth marketing',
    gallery: [
      { title: 'Project one', type: 'campaign', cover: grad('#f0a050', '#33466e', 200) },
      { title: 'Project two', type: 'campaign', cover: grad('#e07c3c', '#26385c', 200) },
      { title: 'Project three', type: 'photography', cover: grad('#f5b878', '#3b5078', 200) },
      { title: 'Project four', type: 'video', duration: '00:32', cover: grad('#c8642a', '#1c2a46', 200) },
    ],
  },
];
