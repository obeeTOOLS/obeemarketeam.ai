const POSTER_FONTS_LINK_ID = 'marketeam-poster-google-fonts';
const POSTER_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Montserrat:ital,wght@0,700;0,800;0,900;1,700;1,800&family=Oswald:wght@600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600;1,700&family=Space+Grotesk:wght@500;600;700&display=swap';

let posterFontsLoadPromise: Promise<void> | null = null;

/**
 * Lazy-loads decorative poster/carousel Google Fonts on demand (Visual Studio & Auto-Poster).
 * Idempotent and bounded by a short timeout so rendering is never blocked offline.
 */
export function ensurePosterFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined') {
    return Promise.resolve();
  }
  if (posterFontsLoadPromise) {
    return posterFontsLoadPromise;
  }

  const existing = document.getElementById(POSTER_FONTS_LINK_ID) as HTMLLinkElement | null;
  if (existing && existing.dataset.loaded === 'true') {
    posterFontsLoadPromise = Promise.resolve();
    return posterFontsLoadPromise;
  }

  posterFontsLoadPromise = new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const timer = window.setTimeout(finish, 2500);

    const link = existing ?? document.createElement('link');
    link.id = POSTER_FONTS_LINK_ID;
    link.rel = 'stylesheet';
    link.href = POSTER_FONTS_HREF;
    link.onload = () => {
      link.dataset.loaded = 'true';
      window.clearTimeout(timer);
      finish();
    };
    link.onerror = () => {
      window.clearTimeout(timer);
      finish();
    };

    if (!existing) {
      document.head.appendChild(link);
    }
  });

  return posterFontsLoadPromise;
}
