/* Génère les pages statiques de la boutique à partir de data/*.json.
   Usage : node tools/build.mjs
   Sortie : index.html, boutique/index.html, produit/<slug>/index.html,
            panier/index.html, assets/js/catalog-data.js, sitemap.xml, robots.txt */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(readFileSync(join(ROOT, 'data/site.json'), 'utf8'));
const catalog = JSON.parse(readFileSync(join(ROOT, 'data/products.json'), 'utf8'));

const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const catLabel = (slug) => (catalog.categories.find((c) => c.slug === slug) || {}).label || 'Produit';
const money = (p) => (p.price == null || p.price === '')
  ? 'Prix sur demande'
  : new Intl.NumberFormat('fr-FR').format(p.price) + ' ' + site.currency;
const BASE = String(site.basePath || '').replace(/\/$/, '');
const route = (path) => BASE + (path === '/' ? '/' : path);
const productPath = (slug) => route(`/produit/${slug}/`);
const assetVersion = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);
const dataScript = '/* Généré par tools/build.mjs — ne pas modifier à la main. */\n' +
  'window.SITE = ' + JSON.stringify(site, null, 2) + ';\n' +
  'window.CATALOG = ' + JSON.stringify(catalog, null, 2) + ';\n';
const styleUrl = route('/assets/css/store.css') + '?v=' + assetVersion(readFileSync(join(ROOT, 'assets/css/store.css')));
const scriptUrl = route('/assets/js/store.js') + '?v=' + assetVersion(readFileSync(join(ROOT, 'assets/js/store.js')));
const dataUrl = route('/assets/js/catalog-data.js') + '?v=' + assetVersion(dataScript);
const abs = (path) => new URL(path, new URL(site.url).origin).href;

const write = (rel, content) => {
  const file = join(ROOT, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

/* ---------- partials ---------- */

const header = (active) => `
<a class="skip-link" href="#contenu">Aller au contenu</a>
<header class="site-header">
  <div class="shell header-inner">
    <a class="brand" href="${route('/')}" aria-label="${esc(site.name)} — accueil">
      <img src="${route('/assets/img/logo-wahabi-retail.webp')}" srcset="${route('/assets/img/logo-wahabi-retail-246.webp')} 246w, ${route('/assets/img/logo-wahabi-retail.webp')} 1000w" sizes="168px" width="168" height="123" alt="${esc(site.name)}">
    </a>
    <button type="button" class="nav-toggle" aria-controls="main-nav" aria-expanded="false" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
    <nav class="main-nav" id="main-nav" aria-label="Navigation boutique">
      <a href="${route('/')}"${active === 'home' ? ' aria-current="page"' : ''}>Accueil</a>
      <a href="${route('/catalogue/')}"${active === 'boutique' ? ' aria-current="page"' : ''}>Boutique</a>
      <a href="${route('/')}#commander"${active === 'how' ? ' aria-current="page"' : ''}>Comment commander</a>
      <a href="mailto:${esc(site.email)}">Contact</a>
    </nav>
    <div class="header-actions">
      <a class="cart-link" href="${route('/panier/')}" data-cart-link>
        Panier <span class="cart-count" data-cart-count hidden>0</span>
      </a>
    </div>
  </div>
</header>`;

const footer = () => `
<footer class="site-footer">
  <div class="shell">
    <div class="footer-grid">
      <div>
        <a class="brand" href="${route('/')}" aria-label="${esc(site.name)} — accueil">
          <img src="${route('/assets/img/logo-wahabi-retail.webp')}" width="120" height="88" alt="${esc(site.name)}" loading="lazy">
        </a>
        <p>Boutique en ligne de ${esc(site.name)}. Une sélection de références pour les commerces, ateliers et points de vente.</p>
      </div>
      <div>
        <h3>Boutique</h3>
        <a href="${route('/catalogue/')}">Tous les produits</a>
        ${catalog.categories.slice(0, 3).map((c) => `<a href="${route('/catalogue/')}?cat=${c.slug}">${esc(c.label)}</a>`).join('\n        ')}
      </div>
      <div>
        <h3>Aide</h3>
        <a href="${route('/')}#commander">Comment commander</a>
        <a href="${route('/panier/')}">Mon panier</a>
        <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>
        <a href="https://wahabifils.com/" rel="noopener">WAHABI GROUP ↗</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${new Date().getFullYear()} ${esc(site.name)} · un projet WAHABI GROUP</span>
      <span>${site.demo ? esc(site.demoNotice) : 'Prix et disponibilités confirmés avant commande.'}</span>
    </div>
  </div>
</footer>
<script src="${dataUrl}"></script>
<script src="${scriptUrl}"></script>`;

const layout = ({ title, description, path, active, body, jsonld = [] }) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0b3327">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(route('/assets/img/logo-wahabi-retail.webp'))}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/webp" href="${route('/assets/img/logo-wahabi-retail-246.webp')}">
<link rel="preload" href="${route('/assets/fonts/playfair-latin-var.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${route('/assets/fonts/manrope-latin-var.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${styleUrl}">
${jsonld.map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`).join('\n')}
</head>
<body class="store-${esc(active)}">
${header(active)}
<main id="contenu">
${body}
</main>
${footer()}
</body>
</html>`;

const plate = (product, compact = true) => {
  const tone = product.visual?.tone || 'green';
  const initial = product.visual?.initial || product.name.slice(0, 2).toUpperCase();
  return `<div class="plate${compact ? ' plate-compact' : ''}" data-tone="${esc(tone)}">
      <span class="plate-initial" aria-hidden="true">${esc(initial)}</span><span class="plate-label">Photo à venir</span>
    </div>`;
};

const card = (product) => `
<article class="product-card">
  <a href="${productPath(product.slug)}" class="product-card-link" aria-hidden="true" tabindex="-1">
    ${plate(product, true)}
  </a>
  <div class="product-card-body">
    <span class="cat">${esc(catLabel(product.category))}</span>
    <h3><a href="${productPath(product.slug)}">${esc(product.name)}</a></h3>
    <span class="price">${esc(money(product))}</span>
    ${product.origin ? `<span class="origin">${esc(product.origin)}</span>` : ''}
    <button type="button" class="store-quick-add" data-quick-add="${esc(product.slug)}" aria-label="Ajouter ${esc(product.name)} au panier" hidden>+ Ajouter</button>
  </div>
</article>`;

/* ---------- home ---------- */

const featured = catalog.products.filter((p) => p.featured).slice(0, 6);


const homeBody = `
<section class="hero">
  <div class="shell hero-inner">
    <div>
      <span class="eyebrow">${esc(site.name)} · boutique en ligne</span>
      <h1>Le bon matériel.<br><em>Au bon endroit.</em></h1>
      <p class="lede">Quincaillerie, électricité, éclairage et finitions à Limania, Sangarédi. Composez votre panier et demandez un devis avant de commander.</p>
      <div class="hero-actions">
        <a class="button" href="${route('/catalogue/')}">Voir la boutique <span aria-hidden="true">→</span></a>
        <a class="button button-ghost" href="#commander">Comment commander</a>
      </div>
      <div class="hero-meta">
        <span>Limania · Sangarédi</span>
        <span>Commande par WhatsApp</span>
        <span>Conseil avant achat</span>
      </div>
    </div>
    <figure class="hero-art"><img src="${route('/assets/img/kamsar-ambiance-v1.webp')}" alt="" width="1260" height="840" fetchpriority="high"><figcaption>Visuel d’ambiance · Illustration</figcaption></figure>
  </div>
</section>

<section class="section">
  <div class="shell">
    <div class="section-head">
      <div>
        <span class="eyebrow">Sélection</span>
        <h2>Quelques références <em>à découvrir.</em></h2>
      </div>
      <a class="text-link" href="${route('/catalogue/')}">Toute la boutique <span aria-hidden="true">→</span></a>
    </div>
    <h2 class="sr-only">Sélection de produits</h2>
    <div class="product-grid">
      ${featured.map(card).join('\n      ')}
    </div>
    ${site.demo ? `<p class="catalog-note">${esc(site.demoNotice)}</p>` : ''}
  </div>
</section>

<section class="section section-mist">
  <div class="shell">
    <div class="section-head">
      <div>
        <span class="eyebrow">Notre approche</span>
        <h2>Simple, <em>sans surprise.</em></h2>
      </div>
      <p>Nous préférons confirmer un prix avec vous plutôt que d'afficher un montant approximatif.</p>
    </div>
    <div class="values">
      <div class="value">
        <span class="value-num">01</span>
        <h3>Sélection</h3>
        <p>Des références issues de fournisseurs déjà documentés, pas un catalogue sans fin.</p>
      </div>
      <div class="value">
        <span class="value-num">02</span>
        <h3>Prix confirmés</h3>
        <p>Chaque demande est chiffrée avant la commande, avec les frais annoncés.</p>
      </div>
      <div class="value">
        <span class="value-num">03</span>
        <h3>Accompagnement</h3>
        <p>Nous vous aidons à préciser le modèle, la quantité et la livraison.</p>
      </div>
    </div>
  </div>
</section>

<section class="section" id="commander">
  <div class="shell">
    <div class="section-head">
      <div>
        <span class="eyebrow">Comment commander</span>
        <h2>Trois étapes, <em>puis nous prenons le relais.</em></h2>
      </div>
    </div>
    <div class="steps">
      <div class="step">
        <span>01</span>
        <h3>Composez</h3>
        <p>Parcourez la boutique et ajoutez les produits qui vous intéressent.</p>
      </div>
      <div class="step">
        <span>02</span>
        <h3>Envoyez</h3>
        <p>Votre panier prépare un message WhatsApp. Vérifiez les quantités avant de l’envoyer.</p>
      </div>
      <div class="step">
        <span>03</span>
        <h3>Confirmez</h3>
        <p>Nous revenons vers vous avec les prix, les délais et la livraison.</p>
      </div>
    </div>
    <div class="notice" style="margin-top:36px">
      <div>${esc(site.orderNote)} ${esc(site.deliveryNote)}</div>
    </div>
  </div>
</section>

<section class="cta-band">
  <div class="shell cta-inner">
    <div>
      <span class="eyebrow">Un produit précis en tête ?</span>
      <h2>Décrivez-le, <em>nous le cherchons.</em></h2>
      <p>Envoyez-nous le modèle, la quantité ou une photo : nous revenons avec une proposition.</p>
    </div>
    <a class="button button-amber" href="mailto:${esc(site.email)}?subject=${encodeURIComponent('Demande de produit — ' + site.name)}">Écrire à la boutique <span aria-hidden="true">↗</span></a>
  </div>
</section>`;

const homeJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: site.name,
    url: site.url,
    email: site.email,
    logo: abs(route('/assets/img/logo-wahabi-retail.webp')),
    parentOrganization: { '@type': 'Organization', name: 'WAHABI GROUP', url: 'https://wahabifils.com/' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: site.url,
  },
];

write('index.html', layout({
  title: `${site.name} — Boutique en ligne à Sangarédi`,
  description: 'WAHABI RETAIL à Sangarédi : quincaillerie, électricité et éclairage. Choisissez vos articles et demandez un devis sur WhatsApp.',
  path: route('/'),
  active: 'home',
  body: homeBody,
  jsonld: homeJsonLd,
}));

/* ---------- boutique ---------- */

const boutiqueBody = `
<section class="page-head">
  <div class="shell">
    <span class="eyebrow">Catalogue</span>
    <h1>Boutique <span class="count" aria-label="${catalog.products.length} produits">${String(catalog.products.length).padStart(2, '0')}</span></h1>
    <p>Prix et disponibilité confirmés par devis.</p>
  </div>
</section>

<section class="catalog-body" data-catalog>
  <div class="shell">
    <div class="catalog-controls">
      <label class="search">
        <span aria-hidden="true">⌕</span>
        <input type="search" data-search placeholder="Rechercher un produit, une catégorie…" aria-label="Rechercher un produit">
      </label>
      <div class="chips" role="group" aria-label="Filtrer par catégorie">
        <button type="button" class="chip" data-filter="all" aria-pressed="true">Tous · ${catalog.products.length}</button>
        ${catalog.categories.map((c) => {
          const n = catalog.products.filter((p) => p.category === c.slug).length;
          return `<button type="button" class="chip" data-filter="${c.slug}" aria-pressed="false">${esc(c.label)} · ${n}</button>`;
        }).join('\n        ')}
      </div>
      <label class="sort">
        <span>Trier</span>
        <select data-sort aria-label="Trier les produits">
          <option value="default">Par défaut</option>
          <option value="name">Nom A–Z</option>
          <option value="category">Catégorie</option>
        </select>
      </label>
    </div>
    <div class="catalog-meta">
      <span data-result-count aria-live="polite"><strong>${catalog.products.length}</strong> produits affichés</span>
      <span>Prix sur demande · confirmation avant commande</span>
    </div>
    <h2 class="sr-only">Produits</h2>
    <div class="product-grid" data-grid>
      ${catalog.products.map(card).join('\n      ')}
    </div>
    <div class="empty" data-empty hidden>
      <h2>Aucun produit ne correspond</h2>
      <p>Essayez un autre mot-clé ou une autre catégorie.</p>
      <button type="button" class="button button-ghost" data-reset>Effacer les filtres</button>
    </div>
    <p class="catalog-note">Les fiches sans photo produit sont signalées. Prix et disponibilités à confirmer sur devis.</p>
  </div>
</section>`;

const boutiqueJsonLd = [{
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Catalogue ' + site.name,
  numberOfItems: catalog.products.length,
  itemListElement: catalog.products.map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    url: abs(productPath(p.slug)),
    name: p.name,
  })),
}];

write('catalogue/index.html', layout({
  title: `Boutique — ${site.name} | Catalogue produits`,
  description: 'Catalogue WAHABI RETAIL : électricité, quincaillerie, éclairage, peinture et plomberie. Recherchez, filtrez et demandez votre devis.',
  path: route('/catalogue/'),
  active: 'boutique',
  body: boutiqueBody,
  jsonld: boutiqueJsonLd,
}));

/* ---------- fiches produit ---------- */

for (const product of catalog.products) {
  const related = catalog.products
    .filter((p) => p.slug !== product.slug && p.category === product.category)
    .concat(catalog.products.filter((p) => p.slug !== product.slug && p.category !== product.category && p.featured))
    .slice(0, 3);

  const body = `
<div class="shell">
  <nav class="breadcrumb" aria-label="Fil d'ariane">
    <a href="${route('/')}">Accueil</a><span aria-hidden="true">/</span>
    <a href="${route('/catalogue/')}">Boutique</a><span aria-hidden="true">/</span>
    <a href="${route('/catalogue/')}?cat=${product.category}">${esc(catLabel(product.category))}</a><span aria-hidden="true">/</span>
    <span aria-current="page">${esc(product.name)}</span>
  </nav>
</div>

<section class="shell product-detail" data-product="${product.slug}">
  <div class="product-media">
    ${plate(product, false)}
  </div>
  <div class="product-info">
    <span class="cat">${esc(catLabel(product.category))}</span>
    <h1>${esc(product.name)}</h1>
    <p class="summary">${esc(product.summary)}</p>

    <div class="price-block">
      <div class="price">${esc(money(product))}<small>Prix confirmé après étude de votre demande.</small></div>
      <span class="stock">Sur demande</span>
    </div>

    <div class="buy-row">
      <div class="qty">
        <button type="button" data-qty-step="-1" aria-label="Diminuer la quantité">−</button>
        <input type="number" inputmode="numeric" min="1" max="999" value="1" data-qty-input aria-label="Quantité">
        <button type="button" data-qty-step="1" aria-label="Augmenter la quantité">+</button>
      </div>
      <button type="button" class="button" data-add>Ajouter au panier</button>
      <button type="button" class="button button-amber" data-buy-now>Demander un devis</button>
    </div>

    <div class="product-actions">
      <button type="button" class="button button-whatsapp" data-share>Partager sur WhatsApp</button>
      <button type="button" class="button button-ghost" data-copy>Copier le lien</button>
    </div>

    <dl class="product-facts">
      ${product.supplier ? `<div class="fact"><dt>Fournisseur</dt><dd>${esc(product.supplier)}</dd></div>` : ''}
      ${product.origin ? `<div class="fact"><dt>Origine</dt><dd>${esc(product.origin)}</dd></div>` : ''}
      <div class="fact"><dt>Conditionnement</dt><dd>${esc(product.unit)}</dd></div>
      <div class="fact"><dt>Commande minimum</dt><dd>${product.moq ? esc(product.moq + ' ' + product.unit) : 'À confirmer'}</dd></div>
      <div class="fact"><dt>Prix</dt><dd>${esc(money(product))}</dd></div>
    </dl>

    <div class="product-body">
      <h2>À propos du produit</h2>
      <p>${esc(product.description)}</p>
    </div>

    <div class="notice" style="margin-top:28px">
      <div>${esc(site.orderNote)} ${esc(site.deliveryNote)}</div>
    </div>
  </div>
</section>

<section class="shell related">
  <h2>À découvrir aussi</h2>
  <div class="product-grid">
    ${related.map(card).join('\n    ')}
  </div>
</section>`;

  const jsonld = [{
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    category: catLabel(product.category),
    brand: { '@type': 'Brand', name: site.name },
    url: abs(productPath(product.slug)),
  }];

  write(`produit/${product.slug}/index.html`, layout({
    title: `${product.name} — ${site.name}`,
    description: product.summary,
    path: productPath(product.slug),
    active: 'boutique',
    body,
    jsonld,
  }));
}

/* ---------- panier ---------- */

const cartBody = `
<section class="page-head">
  <div class="shell">
    <span class="eyebrow">Commande</span>
    <h1>Votre panier</h1>
    <p>Vérifiez les quantités, puis envoyez votre demande. Aucun paiement n'est encaissé sur ce site.</p>
  </div>
</section>

<section class="shell" data-cart-page>
  <div class="cart-empty" data-cart-empty>
    <h2>Votre panier est vide</h2>
    <p>Parcourez la boutique et ajoutez les produits qui vous intéressent.</p>
    <a class="button" href="${route('/catalogue/')}">Voir la boutique <span aria-hidden="true">→</span></a>
  </div>

  <div class="cart-layout">
    <div data-cart-list hidden></div>
    <aside class="cart-summary" data-cart-summary hidden>
      <h2>Récapitulatif</h2>
      <p class="lede">Votre demande est transmise pour confirmation. Aucun paiement en ligne.</p>
      <div class="summary-row" style="margin-top:18px"><span>Articles</span><strong><span data-cart-lines>0</span></strong></div>
      <div class="summary-row"><span>Prix</span><strong>Sur demande</strong></div>
      <div class="summary-row"><span>Livraison</span><strong>À convenir</strong></div>
      <a class="button button-block" data-order href="mailto:${esc(site.email)}?subject=${encodeURIComponent('Commande ' + site.name)}">Demander un devis</a>
      <button type="button" class="button button-ghost button-block" data-clear style="margin-top:10px">Vider le panier</button>
      <div class="notice" data-channel-note></div>
    </aside>
  </div>
</section>`;

write('panier/index.html', layout({
  title: `Panier — ${site.name}`,
  description: 'Votre panier WAHABI RETAIL. Vérifiez les quantités et envoyez votre demande de commande.',
  path: route('/panier/'),
  active: 'cart',
  body: cartBody,
  jsonld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Panier', url: abs(route('/panier/')) }],
}));

/* ---------- données client ---------- */

write('assets/js/catalog-data.js', dataScript);

/* ---------- sitemap + robots ---------- */

const urls = [route('/'), route('/catalogue/'), ...catalog.products.map((p) => productPath(p.slug)), route('/panier/')];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${abs(u)}</loc></url>`).join('\n')}
</urlset>
`);

write('robots.txt', `User-agent: *
Allow: /

Sitemap: ${abs(route('/sitemap.xml'))}
`);

console.log(`OK — ${catalog.products.length} produits, ${urls.length} URLs`);
