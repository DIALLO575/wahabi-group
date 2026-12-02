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

All photographic backgrounds are versioned WebP files in `assets/media/`, served by Vercel with long-lived immutable cache headers. The hero preloads a small portrait crop on phones and a 1500px landscape variant on desktop. Company logos retain original PNG backups while pages show lightweight WebP versions. The photographs are illustrative, not depictions of WAHABI offices or operations. On replacing an asset, increment its filename version to avoid stale cache.
