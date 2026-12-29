// Pictures are uploaded at full size (a screenshot can be 3 MB). Visitors get a smaller copy instead,
// resized and turned into WebP by Next.js's image service as the page asks for it. The original stays as it is.

/** Widths the image service accepts. */
type Width = 640 | 828 | 1080 | 1200 | 1920;

const BLOB_PICTURE = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;

/** The address of a smaller copy. A picture linked from another website is left as it is. */
export function sized(src: string, width: Width): string {
  const ours = (src.startsWith('/') && !src.startsWith('//')) || BLOB_PICTURE.test(src);
  return ours ? `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75` : src;
}
