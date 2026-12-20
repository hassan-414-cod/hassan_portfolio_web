// Types of work. These are the filter tabs next to "Brands I've worked with" on the home page.
// To add one, add a line here, then tag brands with its slug in data/brands.ts.

export type CategorySlug = 'branding' | 'development' | 'production' | 'growth';

export interface Category {
  slug: CategorySlug;
  name: string;
}

export const categories: Category[] = [
  { slug: 'branding', name: 'Branding' },
  { slug: 'development', name: 'Development' },
  { slug: 'production', name: 'Production' },
  { slug: 'growth', name: 'Growth' },
];

export const categoryName = (slug: CategorySlug) =>
  categories.find((c) => c.slug === slug)?.name ?? slug;
