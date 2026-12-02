# WAHABI GROUP — Institutional website

Premium editorial static site, in French, based on the first approved corporate mockup. Uses lightweight HTML/CSS/JavaScript and deploys on Vercel without a build step.

## Pages

- / — institutional home
- /groupe/ — identity, vision and principles
- /activites/ — actual activity and project status
- /activites/wahabi-fils/ — WAHABI & FILS (active commerce)
- /activites/darvil/ — DARVIL (in preparation)
- /secteurs/ — active and exploratory sectors
- /actualites/ — only documented updates
- /contact/ — verified corporate email

## Content and media safeguards

See CONTENT_SOURCES.md. Images are editorial illustrative photography, **not** representations of company property. The group header emblem is cropped directly from the approved WAHABI GROUP artwork in Notion, and the group page shows the complete image. The other business logos come from Drive Work. Other business logos are authentic assets from Drive Work.

## Deployment

Static project, root directory '.', no install/build command. Vercel Git integration to DIALLO575/wahabi-group.

## SEO, sharing and error pages (2 December 2026)

- `sitemap.xml` lists the eight public pages and `robots.txt` declares it.
- Every page carries `rel="canonical"` to `https://wahabifils.com`, plus Open Graph and Twitter Card tags built around `assets/media/og-wahabi-group-1200x630.jpg` (1200×630, 114 KB).
- JSON-LD: `Organization` on every page, `BreadcrumbList` on inner pages. No address, founder, revenue or headcount is asserted — only the documented email, country and sub-brand links.
- A branded `404.html` replaces the Vercel default error page.
- `vercel.json` returns `X-Robots-Tag: noindex, nofollow` when the request host is the preview domain `wahabi-group.vercel.app`, so only the custom domain remains indexable. A second Vercel project (DARVIL) needs the same rule for its own preview host once that host is known.

## Quality

Test mobile menu, keyboard Escape, homepage links, activity status, email links, console errors and 320/375/768/1440px viewports. Avoid publishing new contact/social links without verifying ownership.

## Image performance

All photographic backgrounds are versioned files in `assets/media/`, served by Vercel with long-lived immutable cache headers. Every photograph now ships as AVIF first and WebP as the fallback: `@supports (background-image:image-set(...))` rules at the end of `assets/styles.css` swap the formats, so browsers without AVIF keep the WebP rendering untouched. The hero preloads a portrait crop on phones and a 1500px landscape variant on desktop, both as AVIF. Company logos retain original PNG backups while pages show lightweight WebP versions. The photographs are illustrative, not depictions of WAHABI offices or operations. On replacing an asset, increment its filename version to avoid stale cache.

## Typography and performance (2 December 2026)

- Manrope and Playfair Display (roman + italic) are self-hosted as latin-subset variable WOFF2 in `assets/fonts/` and declared in `assets/styles.css`. No page requests `fonts.googleapis.com` or `fonts.gstatic.com` any more, which removes two third-party DNS/TLS handshakes from the critical path. DM Sans was in the font stack but never used and has been dropped.
- Fonts are preloaded with `fetchpriority="low"` and the italic face is not preloaded: measured on a throttled mobile profile, preloading all three delayed the hero image by ~0.3 s for no visible benefit.
- Small labels (eyebrows, kickers, footer) are raised to 12 px below 760 px wide, so no micro-copy stays unreadable on a phone. Desktop typography is unchanged.
- Contrast: the bronze accent is split in two — `--gold` for the dark hero, a darker value on light backgrounds — so every text/background pair meets WCAG AA 4.5:1. Verified on all 26 pages.

## Accessibility

Card links in the DARVIL directories no longer carry an `aria-label` shorter than their visible text: the accessible name now comes from the card content, which satisfies WCAG 2.5.3 (label in name) and still lets voice control match the visible company name. Toggle labels, skip links and focus outlines are unchanged.
