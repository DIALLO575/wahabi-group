/* WAHABI RETAIL — logique boutique (panier local, filtres, partage).
   Aucune donnée n'est envoyée à un serveur : le panier reste dans le
   navigateur et la commande part par WhatsApp ou par e-mail. */

(function () {
  'use strict';

  var SITE = window.SITE || {};
  var CATALOG = window.CATALOG || { categories: [], products: [] };
  var STORAGE_KEY = 'wr_cart_v1';
  var BASE_PATH = String(SITE.basePath || '').replace(/\/$/, '');
  function route(path) { return BASE_PATH + path; }

  /* ---------- utilitaires ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function productBySlug(slug) {
    for (var i = 0; i < CATALOG.products.length; i++) {
      if (CATALOG.products[i].slug === slug) return CATALOG.products[i];
    }
    return null;
  }

  function categoryLabel(slug) {
    for (var i = 0; i < CATALOG.categories.length; i++) {
      if (CATALOG.categories[i].slug === slug) return CATALOG.categories[i].label;
    }
    return 'Produit';
  }

  function formatPrice(product) {
    if (product.price == null || product.price === '') return 'Prix sur demande';
    try {
      return new Intl.NumberFormat('fr-FR').format(product.price) + ' ' + (SITE.currency || 'GNF');
    } catch (e) {
      return product.price + ' ' + (SITE.currency || 'GNF');
    }
  }

  function productUrl(slug) {
    return route('/produit/' + slug + '/');
  }

  function whatsappNumber() {
    return String(SITE.whatsapp || '').replace(/[^\d]/g, '');
  }

  /* ---------- panier ---------- */

  function readCart() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (line) {
        return line && typeof line.slug === 'string' && productBySlug(line.slug) && line.qty > 0;
      }).map(function (line) {
        return { slug: line.slug, qty: Math.min(999, Math.max(1, parseInt(line.qty, 10) || 1)) };
      });
    } catch (e) {
      return [];
    }
  }

  function writeCart(lines) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)); } catch (e) { /* stockage indisponible */ }
    updateCartBadge();
    document.dispatchEvent(new CustomEvent('cart:change', { detail: { lines: lines } }));
  }

  function cartCount() {
    return readCart().reduce(function (sum, line) { return sum + line.qty; }, 0);
  }

  function addToCart(slug, qty) {
    var product = productBySlug(slug);
    if (!product) return false;
    var lines = readCart();
    var existing = null;
    for (var i = 0; i < lines.length; i++) if (lines[i].slug === slug) existing = lines[i];
    if (existing) existing.qty = Math.min(999, existing.qty + qty);
    else lines.push({ slug: slug, qty: Math.min(999, Math.max(1, qty)) });
    writeCart(lines);
    return true;
  }

  function setQty(slug, qty) {
    var lines = readCart();
    var next = [];
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].slug !== slug) { next.push(lines[i]); continue; }
      if (qty > 0) next.push({ slug: slug, qty: Math.min(999, qty) });
    }
    writeCart(next);
  }

  function removeFromCart(slug) {
    writeCart(readCart().filter(function (line) { return line.slug !== slug; }));
  }

  function clearCart() { writeCart([]); }

  function updateCartBadge() {
    var count = cartCount();
    $$('[data-cart-count]').forEach(function (el) {
      el.textContent = String(count);
      el.hidden = count === 0;
    });
    $$('[data-cart-count]').forEach(function (el) {
      el.setAttribute('aria-live', 'polite');
    });
  }

  /* ---------- commande ---------- */

  function orderLines() {
    return readCart().map(function (line) {
      var p = productBySlug(line.slug);
      return '- ' + line.qty + ' × ' + p.name + ' (' + categoryLabel(p.category) + ')';
    });
  }

  function buildOrderMessage() {
    var lines = orderLines();
    if (!lines.length) return '';
    return 'Bonjour WAHABI RETAIL,\n\nJe souhaite commander :\n' + lines.join('\n') +
      '\n\nMerci de me confirmer les prix, la disponibilité et les modalités de livraison.';
  }

  function orderHref() {
    var message = buildOrderMessage();
    var number = whatsappNumber();
    if (number) return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
    var subject = 'Commande WAHABI RETAIL';
    return 'mailto:' + (SITE.email || '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
  }

  function orderChannelLabel() {
    return whatsappNumber() ? 'Commander sur WhatsApp' : 'Envoyer la commande par e-mail';
  }

  /* ---------- toast ---------- */

  var toastTimer = null;
  function toast(message, linkHref, linkLabel) {
    var el = $('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.innerHTML = esc(message) + (linkHref ? ' <a href="' + esc(linkHref) + '">' + esc(linkLabel || 'Voir') + '</a>' : '');
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4200);
  }

  /* ---------- rendu des cartes ---------- */

  function plateHtml(product, options) {
    var opts = options || {};
    var tone = (product.visual && product.visual.tone) || 'green';
    var initial = (product.visual && product.visual.initial) || product.name.slice(0, 2).toUpperCase();
    var cls = 'plate' + (opts.compact ? ' plate-compact' : '');
    return '<div class="' + cls + '" data-tone="' + esc(tone) + '">' +
      '<span class="plate-initial" aria-hidden="true">' + esc(initial) + '</span>' +
      '<span class="plate-label">Photo à venir</span>' +
      '</div>';
  }

  function cardHtml(product) {
    return '<article class="product-card">' +
      '<a href="' + esc(productUrl(product.slug)) + '" class="product-card-link" aria-hidden="true" tabindex="-1">' +
        plateHtml(product, { compact: true }) +
      '</a>' +
      '<div class="product-card-body">' +
        '<span class="cat">' + esc(categoryLabel(product.category)) + '</span>' +
        '<h3><a href="' + esc(productUrl(product.slug)) + '">' + esc(product.name) + '</a></h3>' +
        '<span class="price">' + esc(formatPrice(product)) + '</span>' +
        (product.origin ? '<span class="origin">' + esc(product.origin) + '</span>' : '') +
        '<button type="button" class="store-quick-add" data-quick-add="' + esc(product.slug) + '" aria-label="Ajouter ' + esc(product.name) + ' au panier">+ Ajouter</button>' +
      '</div>' +
    '</article>';
  }

  /* ---------- catalogue ---------- */

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-quick-add]');
    if (!button) return;
    var slug = button.getAttribute('data-quick-add');
    var product = productBySlug(slug);
    if (product && addToCart(slug, 1)) toast(product.name + ' ajouté au panier.', route('/panier/'), 'Voir le panier');
  });
  $$('[data-quick-add]').forEach(function (button) { button.hidden = false; });

  function initCatalog() {
    var root = $('[data-catalog]');
    if (!root) return;

    var grid = $('[data-grid]', root);
    var empty = $('[data-empty]', root);
    var countEl = $('[data-result-count]', root);
    var search = $('[data-search]', root);
    var sort = $('[data-sort]', root);
    var chips = $$('[data-filter]', root);
    var state = { q: '', cat: 'all', sort: 'default' };

    var params = new URLSearchParams(location.search);
    if (params.get('cat')) state.cat = params.get('cat');
    if (params.get('q')) { state.q = params.get('q'); if (search) search.value = state.q; }
    if (params.get('tri')) state.sort = params.get('tri');

    function normalizeSearch(value) { return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

    function matches(product) {
      if (state.cat !== 'all' && product.category !== state.cat) return false;
      if (!state.q) return true;
      var hay = normalizeSearch([product.name, product.summary, product.description, categoryLabel(product.category), product.supplier, product.origin].join(' '));
      return normalizeSearch(state.q).split(/\s+/).filter(Boolean).every(function (word) {
        return hay.indexOf(word) !== -1;
      });
    }

    function render() {
      var list = CATALOG.products.filter(matches);
      if (state.sort === 'name') {
        list.sort(function (a, b) { return a.name.localeCompare(b.name, 'fr'); });
      } else if (state.sort === 'category') {
        list.sort(function (a, b) { return categoryLabel(a.category).localeCompare(categoryLabel(b.category), 'fr') || a.name.localeCompare(b.name, 'fr'); });
      }
      grid.innerHTML = list.map(cardHtml).join('');
      empty.hidden = list.length > 0;
      if (countEl) {
        countEl.innerHTML = '<strong>' + list.length + '</strong> produit' + (list.length > 1 ? 's' : '') + ' affiché' + (list.length > 1 ? 's' : '');
      }
      chips.forEach(function (chip) {
        var on = chip.getAttribute('data-filter') === state.cat;
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.cat = chip.getAttribute('data-filter');
        render();
      });
    });

    if (search) {
      var timer = null;
      search.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () { state.q = search.value.trim(); render(); }, 120);
      });
    }

    if (sort) {
      sort.value = state.sort;
      sort.addEventListener('change', function () { state.sort = sort.value; render(); });
    }

    var reset = $('[data-reset]', root);
    if (reset) reset.addEventListener('click', function () {
      state = { q: '', cat: 'all', sort: 'default' };
      if (search) search.value = '';
      if (sort) sort.value = 'default';
      render();
      if (search) search.focus();
    });

    render();
  }

  /* ---------- fiche produit ---------- */

  function initProductPage() {
    var root = $('[data-product]');
    if (!root) return;
    var slug = root.getAttribute('data-product');
    var product = productBySlug(slug);
    if (!product) return;

    var qtyInput = $('[data-qty-input]', root);
    var addBtn = $('[data-add]', root);
    var buyBtn = $('[data-buy-now]', root);
    var shareBtn = $('[data-share]', root);
    var copyBtn = $('[data-copy]', root);

    function currentQty() {
      var n = parseInt(qtyInput && qtyInput.value, 10);
      return isFinite(n) && n > 0 ? Math.min(999, n) : 1;
    }

    $$('[data-qty-step]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = currentQty() + parseInt(btn.getAttribute('data-qty-step'), 10);
        qtyInput.value = String(Math.min(999, Math.max(1, next)));
      });
    });

    if (qtyInput) qtyInput.addEventListener('change', function () {
      qtyInput.value = String(currentQty());
    });

    if (addBtn) addBtn.addEventListener('click', function () {
      addToCart(slug, currentQty());
      toast('Ajouté au panier : ' + product.name, route('/panier/'), 'Voir le panier');
    });

    if (buyBtn) buyBtn.addEventListener('click', function () {
      addToCart(slug, currentQty());
      location.href = route('/panier/');
    });

    if (shareBtn) shareBtn.addEventListener('click', function () {
      var url = productUrl(slug);
      var text = product.name + ' — ' + (SITE.name || 'WAHABI RETAIL');
      if (navigator.share) {
        navigator.share({ title: text, text: product.summary, url: url }).catch(function () {});
        return;
      }
      window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
    });

    if (copyBtn) copyBtn.addEventListener('click', function () {
      var url = productUrl(slug);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast('Lien du produit copié'); }, function () { toast('Copie impossible sur ce navigateur'); });
      } else {
        toast('Lien : ' + url);
      }
    });
  }

  /* ---------- panier ---------- */

  function initCartPage() {
    var root = $('[data-cart-page]');
    if (!root) return;

    var list = $('[data-cart-list]', root);
    var empty = $('[data-cart-empty]', root);
    var summary = $('[data-cart-summary]', root);
    var countEl = $('[data-cart-lines]', root);
    var orderBtn = $('[data-order]', root);
    var clearBtn = $('[data-clear]', root);
    var channelNote = $('[data-channel-note]', root);

    function render() {
      var lines = readCart();
      var hasItems = lines.length > 0;

      list.hidden = !hasItems;
      summary.hidden = !hasItems;
      empty.hidden = hasItems;

      list.innerHTML = lines.map(function (line) {
        var p = productBySlug(line.slug);
        return '<div class="cart-item" data-line="' + esc(p.slug) + '">' +
          '<a href="' + esc(productUrl(p.slug)) + '" aria-hidden="true" tabindex="-1">' + plateHtml(p, { compact: true }) + '</a>' +
          '<div>' +
            '<h3><a href="' + esc(productUrl(p.slug)) + '">' + esc(p.name) + '</a></h3>' +
            '<div class="meta">' + esc(categoryLabel(p.category)) + ' · ' + esc(p.origin || '') + '</div>' +
            '<div class="meta">' + esc(formatPrice(p)) + '</div>' +
          '</div>' +
          '<div class="line-right">' +
            '<div class="qty">' +
              '<button type="button" data-line-step="-1" aria-label="Retirer un ' + esc(p.name) + '">−</button>' +
              '<input type="number" inputmode="numeric" min="1" max="999" value="' + line.qty + '" aria-label="Quantité pour ' + esc(p.name) + '" data-line-input>' +
              '<button type="button" data-line-step="1" aria-label="Ajouter un ' + esc(p.name) + '">+</button>' +
            '</div>' +
            '<button type="button" class="remove" data-line-remove>Retirer</button>' +
          '</div>' +
        '</div>';
      }).join('') + '<p class="cart-continue"><a class="text-link" href="' + route('/catalogue/') + '">Continuer mes achats <span aria-hidden="true">→</span></a></p>';

      var units = lines.reduce(function (sum, l) { return sum + l.qty; }, 0);
      if (countEl) countEl.textContent = String(units);
      if (orderBtn) {
        orderBtn.textContent = orderChannelLabel();
        orderBtn.setAttribute('href', hasItems ? orderHref() : '#');
        if (whatsappNumber()) {
          orderBtn.setAttribute('target', '_blank');
          orderBtn.setAttribute('rel', 'noopener');
        } else {
          orderBtn.removeAttribute('target');
          orderBtn.removeAttribute('rel');
        }
      }
      if (channelNote) {
        channelNote.textContent = whatsappNumber()
          ? 'Votre demande s’ouvre dans WhatsApp, prête à envoyer.'
          : 'Le numéro WhatsApp de la boutique n’est pas encore configuré : la demande part par e-mail.';
      }
      updateCartBadge();
    }

    list.addEventListener('click', function (event) {
      var item = event.target.closest('.cart-item');
      if (!item) return;
      var slug = item.getAttribute('data-line');
      if (event.target.closest('[data-line-remove]')) {
        removeFromCart(slug);
        render();
        return;
      }
      var stepBtn = event.target.closest('[data-line-step]');
      if (stepBtn) {
        var line = readCart().filter(function (l) { return l.slug === slug; })[0];
        var qty = (line ? line.qty : 1) + parseInt(stepBtn.getAttribute('data-line-step'), 10);
        setQty(slug, qty);
        render();
      }
    });

    list.addEventListener('change', function (event) {
      var input = event.target.closest('[data-line-input]');
      if (!input) return;
      var item = input.closest('.cart-item');
      var slug = item.getAttribute('data-line');
      var qty = parseInt(input.value, 10);
      setQty(slug, isFinite(qty) && qty > 0 ? qty : 1);
      render();
    });

    if (orderBtn) orderBtn.addEventListener('click', function (event) {
      if (!readCart().length) event.preventDefault();
    });

    if (clearBtn) clearBtn.addEventListener('click', function () {
      clearCart();
      render();
      toast('Panier vidé');
    });

    document.addEventListener('cart:change', render);
    render();
  }

  /* ---------- navigation ---------- */

  function initNav() {
    var toggle = $('.nav-toggle');
    var nav = $('#main-nav');
    if (!toggle || !nav) return;
    function close() {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Ouvrir le menu');
    }
    toggle.addEventListener('click', function () {
      var open = !nav.classList.contains('open');
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
    document.addEventListener('pointerdown', function (e) {
      if (!nav.contains(e.target) && !toggle.contains(e.target)) close();
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) close(); }, { passive: true });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  }

  /* ---------- démarrage ---------- */

  document.addEventListener('DOMContentLoaded', function () {
    initNav();
    updateCartBadge();
    initCatalog();
    initProductPage();
    initCartPage();
  });
})();
