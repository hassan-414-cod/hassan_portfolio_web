// The shape of everything you can edit from /admin, and the checks every save goes through.
// The admin and the website both use these types, so they always agree.

export interface Category {
  slug: string;
  name: string;
}

export type GalleryType = 'campaign' | 'video' | 'photography';

export const galleryTypes: { slug: GalleryType; name: string }[] = [
  { slug: 'campaign', name: 'Campaign' },
  { slug: 'video', name: 'Video' },
  { slug: 'photography', name: 'Photography' },
];

export interface GalleryItem {
  title: string;
  type: GalleryType;
  cover: string;      // placeholder color used when there is no picture
  image: string;      // picture (uploaded from the admin)
  duration: string;   // shown on video tiles, e.g. 01:24
  link: string;       // optional: opens when the tile is clicked (a video or article link)
}

export interface Brand {
  slug: string;       // the address of its page: /brands/<slug>
  name: string;
  discipline: string; // the grey line under the name on the home card
  categories: string[]; // tags: slugs of the categories below
  cover: string;      // placeholder color used when there is no picture
  image: string;      // cover picture for the home card
  tagline: string;
  summary: string;
  client: string;
  scope: string;
  covers?: string[];  // extra cover pictures: with "image" they fade through as a slideshow on the home card
  website?: string;   // the brand's own website (used by the admin to fetch preview pictures; shown as a link)
  gallery: GalleryItem[];
}

/** One piece of work on the Projects page. What it shows depends on what is filled in: a video, a YouTube or
    Vimeo link, a picture, or a website link. */
export interface Project {
  title: string;
  text: string;         // one line under the title (optional)
  details: string;      // longer description, shown when the visitor asks for it (optional)
  categories: string[]; // tags, the same list the brands use
  video: string;        // uploaded video file
  image: string;        // picture, or the still shown before the video plays
  link: string;         // website, YouTube or Vimeo link
  ratio: number;        // shape of the video or picture (width / height); 0 = not measured yet
}

export interface ServiceItem {
  title: string;
  text: string;
}

export interface JourneyItem {
  when: string;  // e.g. a year or a phase ("2021", "Today")
  title: string;
  text: string;
}

export interface SiteContent {
  site: {
    name: string;            // shown top left on every page
    email: string;           // shown on the Contact page
    phone: string;           // shown on the Contact page, with call and WhatsApp buttons (empty = hidden)
    metaTitle: string;       // browser tab title and search result title
    metaDescription: string; // search result description
  };
  home: {
    heroImage: string;
    heroZoom: number;        // 100 to 300 (percent): how much the hero picture is zoomed in
    heroX: number;           // 0 to 100: which part of the picture stays in view, left to right
    heroY: number;           // 0 to 100: top to bottom
    heroTitle: string;       // line breaks are kept; the orange full stop is added for you
    heroSub: string;
    brandsTitle: string;
    servicesTitle: string;
    services: ServiceItem[]; // the Services section under the brands (empty = hidden, with its menu link)
    ctaTitle: string;
    ctaLabel: string;
  };
  about: {
    label: string;
    title: string;           // line breaks are kept; the orange full stop is added for you
    role: string;
    paragraphs: string[];
    linkLabel: string;
    photo: string;       // black and white photo, shown by default
    photoColor: string;  // colour photo, revealed where the lamp's light falls (optional)
    photoLamp: string;   // picture of the swinging lamp with a transparent background (optional)
    photoShadow: string; // the floor shadow as a separate picture (black with transparency), moves against the lamp (optional)
    journeyTitle: string; // heading of the section below the photo (empty = the section is hidden)
    journey: JourneyItem[];
  };
  categories: Category[];
  brands: Brand[];
  projects: Project[];
}

export const DEFAULT_COVER = 'linear-gradient(135deg, #2b3f66, #0d1830)';

// ---------- checks ----------

const LIMITS = { brands: 60, gallery: 40, paragraphs: 10, categories: 20, journey: 20, covers: 8, services: 12, projects: 100 };

/** The pictures a brand card cycles through: its cover first, then the extra covers (no repeats). */
export function cardSlides(b: Pick<Brand, 'image' | 'covers'>): string[] {
  return [b.image, ...(b.covers || [])].filter((u, i, all) => !!u && all.indexOf(u) === i);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '';
}

// A picture address must be a path on this site or an https link, with no characters that could break out of a CSS url().
function imageUrl(v: unknown): string {
  const s = str(v, 600);
  return /^(\/|https:\/\/)[^\s"'()<>\\]*$/.test(s) ? s : '';
}

// Content saved before the lamp photos existed has no colour/lamp keys and an empty photo: it gets the new defaults.
// Once saved again the keys exist, so an empty photo (removed on purpose) stays empty.
function aboutPhotos(about: any, fb: SiteContent['about']) {
  const legacy = about.photoColor === undefined && about.photoLamp === undefined && !imageUrl(about.photo);
  if (legacy) return { photo: fb.photo, photoColor: fb.photoColor, photoLamp: fb.photoLamp, photoShadow: fb.photoShadow };
  const lamp = imageUrl(about.photoLamp);
  // saved before the shadow existed: it belongs to the default photos only
  const shadow = about.photoShadow === undefined ? (lamp === fb.photoLamp ? fb.photoShadow : '') : imageUrl(about.photoShadow);
  return { photo: imageUrl(about.photo), photoColor: imageUrl(about.photoColor), photoLamp: lamp, photoShadow: shadow };
}

function num(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

function linkUrl(v: unknown): string {
  const s = str(v, 600);
  return /^https?:\/\/[^\s"'<>\\]+$/.test(s) ? s : '';
}

function email(v: unknown, fallback: string): string {
  const s = str(v, 200);
  return /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(s) ? s : fallback;
}

function cover(v: unknown): string {
  const s = str(v, 200);
  return /^linear-gradient\([#0-9a-zA-Z(),.%\s-]*\)$/.test(s) ? s : DEFAULT_COVER;
}

/** Cleans anything sent to the server into valid content. Throws a readable message when something is wrong. */
export function sanitizeContent(raw: unknown, fallback: SiteContent): SiteContent {
  if (!raw || typeof raw !== 'object') throw new Error('Nothing to save.');
  const r = raw as Record<string, any>;
  const site = r.site ?? {};
  const home = r.home ?? {};
  const about = r.about ?? {};

  // categories (tags)
  if (!Array.isArray(r.categories)) throw new Error('Tags are missing.');
  if (r.categories.length > LIMITS.categories) throw new Error(`Use at most ${LIMITS.categories} tags.`);
  const seenCat = new Set<string>();
  const categories: Category[] = r.categories.map((c: any) => {
    const name = str(c?.name, 40);
    if (!name) throw new Error('Every tag needs a name.');
    const slug = slugify(str(c?.slug, 60) || name);
    if (!slug) throw new Error(`The tag "${name}" needs letters or numbers in its name.`);
    if (seenCat.has(slug)) throw new Error(`Two tags are called "${name}". Give each tag its own name.`);
    seenCat.add(slug);
    return { slug, name };
  });

  // brands
  if (!Array.isArray(r.brands)) throw new Error('Brands are missing.');
  if (r.brands.length > LIMITS.brands) throw new Error(`Use at most ${LIMITS.brands} brands.`);
  const seenBrand = new Set<string>();
  const brands: Brand[] = r.brands.map((b: any) => {
    const name = str(b?.name, 80);
    if (!name) throw new Error('Every brand needs a name.');
    const slug = slugify(str(b?.slug, 60) || name);
    if (!slug) throw new Error(`The brand "${name}" needs letters or numbers in its name.`);
    if (seenBrand.has(slug)) throw new Error(`Two brands use the page address "${slug}". Change one of the addresses.`);
    seenBrand.add(slug);

    const gallery: GalleryItem[] = (Array.isArray(b?.gallery) ? b.gallery : []).slice(0, LIMITS.gallery).map((g: any) => ({
      title: str(g?.title, 80) || 'Untitled',
      type: galleryTypes.some((t) => t.slug === g?.type) ? (g.type as GalleryType) : 'campaign',
      cover: cover(g?.cover),
      image: imageUrl(g?.image),
      duration: str(g?.duration, 12),
      link: linkUrl(g?.link),
    }));
    if (Array.isArray(b?.gallery) && b.gallery.length > LIMITS.gallery) throw new Error(`"${name}" has more than ${LIMITS.gallery} gallery items.`);

    return {
      slug,
      name,
      discipline: str(b?.discipline, 80),
      categories: (Array.isArray(b?.categories) ? b.categories : []).filter((c: unknown) => typeof c === 'string' && seenCat.has(c)),
      cover: cover(b?.cover),
      image: imageUrl(b?.image),
      tagline: str(b?.tagline, 120),
      summary: str(b?.summary, 600),
      client: str(b?.client, 80),
      scope: str(b?.scope, 120),
      covers: (Array.isArray(b?.covers) ? b.covers : []).slice(0, LIMITS.covers).map(imageUrl).filter(Boolean),
      website: linkUrl(b?.website),
      gallery,
    };
  });

  // projects (content saved before the Projects page existed has none)
  const list = Array.isArray(r.projects) ? r.projects : [];
  if (list.length > LIMITS.projects) throw new Error(`Use at most ${LIMITS.projects} projects.`);
  const projects: Project[] = list.map((p: any) => ({
    title: str(p?.title, 80) || 'Untitled',
    text: str(p?.text, 200),
    details: str(p?.details, 800),
    categories: (Array.isArray(p?.categories) ? p.categories : []).filter((c: unknown) => typeof c === 'string' && seenCat.has(c)),
    video: imageUrl(p?.video), // same rule as pictures: a path on this site or an https address
    image: imageUrl(p?.image),
    link: linkUrl(p?.link),
    ratio: Number(p?.ratio) >= 0.2 && Number(p?.ratio) <= 5 ? Math.round(Number(p.ratio) * 10000) / 10000 : 0,
  }));

  const paragraphs = (Array.isArray(about.paragraphs) ? about.paragraphs : [])
    .slice(0, LIMITS.paragraphs)
    .map((p: unknown) => str(p, 1200))
    .filter(Boolean);

  // The journey: content saved before it existed gets the defaults; once saved, an empty list stays empty (hidden).
  const journey: JourneyItem[] = about.journey === undefined
    ? fallback.about.journey
    : (Array.isArray(about.journey) ? about.journey : [])
        .slice(0, LIMITS.journey)
        .map((j: any) => ({ when: str(j?.when, 30), title: str(j?.title, 100), text: str(j?.text, 800) }))
        .filter((j: JourneyItem) => j.title || j.text);

  // Services: content saved before the section existed gets the defaults; once saved, an empty list stays empty.
  const services: ServiceItem[] = home.services === undefined
    ? fallback.home.services
    : (Array.isArray(home.services) ? home.services : [])
        .slice(0, LIMITS.services)
        .map((s: any) => ({ title: str(s?.title, 80), text: str(s?.text, 300) }))
        .filter((s: ServiceItem) => s.title || s.text);

  return {
    site: {
      name: str(site.name, 60) || fallback.site.name,
      email: email(site.email, fallback.site.email),
      phone: site.phone === undefined ? fallback.site.phone : str(site.phone, 30).replace(/[^\d+()\-\s]/g, ''),
      metaTitle: str(site.metaTitle, 80) || fallback.site.metaTitle,
      metaDescription: str(site.metaDescription, 300),
    },
    home: {
      heroImage: imageUrl(home.heroImage),
      heroZoom: num(home.heroZoom, 100, 300, fallback.home.heroZoom),
      heroX: num(home.heroX, 0, 100, fallback.home.heroX),
      heroY: num(home.heroY, 0, 100, fallback.home.heroY),
      heroTitle: str(home.heroTitle, 120) || fallback.home.heroTitle,
      heroSub: str(home.heroSub, 240),
      brandsTitle: str(home.brandsTitle, 80) || fallback.home.brandsTitle,
      servicesTitle: home.servicesTitle === undefined ? fallback.home.servicesTitle : str(home.servicesTitle, 80),
      services,
      ctaTitle: str(home.ctaTitle, 80),
      ctaLabel: str(home.ctaLabel, 40),
    },
    about: {
      label: str(about.label, 60),
      title: str(about.title, 80) || fallback.about.title,
      role: str(about.role, 120),
      paragraphs,
      linkLabel: str(about.linkLabel, 40),
      ...aboutPhotos(about, fallback.about),
      journeyTitle: about.journeyTitle === undefined ? fallback.about.journeyTitle : str(about.journeyTitle, 60),
      journey,
    },
    categories,
    brands,
    projects,
  };
}
