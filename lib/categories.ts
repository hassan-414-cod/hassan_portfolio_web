// Types of work. These fill the category dropdown on the home page.
// To add one, add a line here, then tag brands with its slug in data/brands.ts.

export type CategorySlug = 'web' | 'marketing' | 'video' | 'design' | 'tools';

export interface Category {
  slug: CategorySlug;
  name: string;
}

export const categories: Category[] = [
  { slug: 'web', name: 'Web' },
  { slug: 'marketing', name: 'Marketing' },
  { slug: 'video', name: 'Video' },
  { slug: 'design', name: 'Design' },
  { slug: 'tools', name: 'Tools' },
];

export const categoryName = (slug: CategorySlug) =>
  categories.find((c) => c.slug === slug)?.name ?? slug;
