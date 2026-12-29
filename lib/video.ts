// Video rules shared by the admin, the upload route and the Projects page.

// Kept small on purpose: the free storage plan allows 10 GB of downloads a month, shared with the whole site.
export const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

export interface Embed {
  src: string;      // address for the player frame
  vertical: boolean; // YouTube Shorts are tall
}

/** The player address for a YouTube or Vimeo link (starts muted and repeats), or null for any other link. */
export function embedFor(link: string): Embed | null {
  let u: URL;
  try {
    u = new URL(link);
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m)\./, '');
  const parts = u.pathname.split('/').filter(Boolean);

  if (host === 'youtube.com' || host === 'youtu.be') {
    const short = parts[0] === 'shorts';
    const id =
      host === 'youtu.be' ? parts[0] : short || parts[0] === 'embed' || parts[0] === 'live' ? parts[1] : u.searchParams.get('v');
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return {
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&playsinline=1&rel=0&enablejsapi=1`,
      vertical: short,
    };
  }
  if (host === 'vimeo.com') {
    const id = parts.find((p) => /^\d+$/.test(p));
    if (!id) return null;
    return { src: `https://player.vimeo.com/video/${id}?autoplay=1&muted=1&loop=1&playsinline=1`, vertical: false };
  }
  return null;
}
