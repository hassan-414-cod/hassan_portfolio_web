# Legacy backups

Saved copies of the pages that existed before the brands restructure. None of these files are part of the site (they sit outside `app/` and use a `.bak` extension, so Next.js ignores them).

| File | What it was |
| --- | --- |
| `web-page.tsx.bak` | The full web developer page: hero, all 9 project cards with live previews, contact, footer, modals. Was at `/web`. |
| `home-carousel-page.tsx.bak` | The tilted-card category carousel home page. |
| `categories-page.tsx.bak` | The Grid/List category page. Was at `/categories`. |
| `category-placeholder-page.tsx.bak` | The empty placeholder page for Marketing, Videos, Design and AI Tools. |

The project links and profile details are also saved as data in `data/web-projects.ts`.

The original live portfolio (before any of this work) is in git history at commit `83b3555` and on GitHub at `hassan-414-cod/hassan_portfolio_web`.

To restore the old web page: copy `web-page.tsx.bak` to `app/web/page.tsx` (fix its `Navbar` import if needed).
