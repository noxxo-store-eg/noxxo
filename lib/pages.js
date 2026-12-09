// Storefront pages.
import { esc, money, fmtDate, fmtDateTime, qs } from './util.js';
import { t } from './i18n.js';
import { layout, productCard, priceBlock, sectionHead, breadcrumbs, icon, stockState, trustRow, whatsappLink } from './layout.js';
import { list as shipList, quote as shipQuote } from './shipping.js';
import * as cartlib from './cart.js';
import * as pricing from './pricing.js';

const prose = (paras) => (Array.isArray(paras) ? paras : [paras]).map((p) => `<p>${esc(p)}</p>`).join('');
const sizeLabel = (lang, s) => (String(s).toUpperCase() === 'ONE' ? t(lang, 'product.oneSize') : s);

function activeProducts(db) { return db.products.filter((p) => p.active); }

// ---------------------------------------------------------------- home
export function home(ctx) {
  const { lang, db } = ctx;
  const all = activeProducts(db);
  const newOnes = [...all].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
  const best = all.filter((p) => p.badge === 'best');
  const bestList = [...best, ...all.filter((p) => p.badge !== 'best')].slice(0, 4);
  const reviews = db.reviews || [];
  const ig = ctx.settings.instagram || 'noxxo';

  const heroProduct = all.find((p) => p.featured) || all[0];

  const body = `
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="kicker"><span class="kicker-dot"></span>${esc(t(lang, 'home.kicker'))}</p>
        <h1 class="hero-title"><span class="line">BREAK THE</span><span class="line accent">ORDINARY</span></h1>
        <p class="hero-ar">${esc(t(lang, 'home.titleAr'))}</p>
        <p class="hero-sub">${esc(t(lang, 'home.sub'))}</p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="/shop">${esc(t(lang, 'home.cta'))} ${icon.arrow}</a>
          <a class="btn btn-ghost btn-lg" href="/shop?sort=new">${esc(t(lang, 'home.cta2'))}</a>
        </div>
        <ul class="hero-trust">
          <li>${icon.truck}<span>${esc(t(lang, 'home.trust2'))}</span></li>
          <li>${icon.shield}<span>${esc(t(lang, 'home.trust1'))}</span></li>
          <li>${icon.refresh}<span>${esc(t(lang, 'home.trust3'))}</span></li>
        </ul>
      </div>
      <div class="hero-media">
        <div class="hero-frame"></div>
        ${heroProduct ? `<a class="hero-card" href="/product/${esc(heroProduct.slug)}">
          <img src="${esc(heroProduct.images?.[0] || '/img/hero.png')}" alt="${esc(heroProduct.name[lang])}" width="1200" height="1600" fetchpriority="high">
          <span class="hero-card-tag"><b>${esc(heroProduct.name[lang])}</b><i>${esc(money(heroProduct.price, lang))}</i></span>
        </a>` : `<img class="hero-card" src="/img/hero.png" alt="NOXXO" width="1200" height="1600">`}
      </div>
    </div>
  </section>

  <div class="marquee" aria-hidden="true"><div class="marquee-track">
    ${Array.from({ length: 4 }).map(() => `<span>${esc(t(lang, 'home.marquee'))}</span><b>✦</b>`).join('')}
  </div></div>

  <section class="trust-bar">
    <div class="wrap trust-grid">
      ${[
        ['truck', 'home.trust2', 'home.trust2s'],
        ['shield', 'home.trust1', 'home.trust1s'],
        ['refresh', 'home.trust3', 'home.trust3s'],
        ['star', 'home.trust4', 'home.trust4s'],
      ].map(([ic, k1, k2]) => `<div class="trust-item">${icon[ic]}<div><strong>${esc(t(lang, k1))}</strong><span>${esc(t(lang, k2))}</span></div></div>`).join('')}
    </div>
  </section>

  ${(() => {
    const b = pricing.bundleRule(ctx.settings);
    return b.enabled ? `<div class="offer-strip"><div class="wrap">
      <span>${icon.star}${esc(t(lang, 'home.offerStrip', { qty: b.qty, percent: b.percent }))}</span>
      <a href="/shop">${esc(t(lang, 'common.viewAll'))} ${icon.arrow}</a>
    </div></div>` : '';
  })()}

  <section class="section">
    <div class="wrap">
      ${sectionHead(lang, t(lang, 'home.newTitle'), t(lang, 'home.newSub'), { href: '/shop?sort=new' })}
      <div class="grid-products">${newOnes.map((p) => productCard(p, lang, { eager: true })).join('')}</div>
    </div>
  </section>

  <section class="section section-alt">
    <div class="wrap">
      ${sectionHead(lang, t(lang, 'home.bestTitle'), t(lang, 'home.bestSub'), { href: '/shop?sort=best' })}
      <div class="grid-products">${bestList.map((p) => productCard(p, lang)).join('')}</div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      ${sectionHead(lang, t(lang, 'home.collectionsTitle'), t(lang, 'home.collectionsSub'), { href: '/collections' })}
      <div class="grid-collections">
        ${(db.categories || []).map((c) => `<a class="coll-tile" href="/shop?category=${esc(c.slug)}">
          <img src="${esc(c.image)}" alt="${esc(c.name[lang])}" loading="lazy" width="1200" height="1500">
          <span class="coll-name">${esc(c.name[lang])}</span>
          <span class="coll-arrow">${icon.arrow}</span>
        </a>`).join('')}
      </div>
    </div>
  </section>

  <section class="section story">
    <div class="wrap story-grid">
      <div class="story-media"><img src="/img/story.png" alt="NOXXO" loading="lazy" width="1200" height="1400"></div>
      <div class="story-copy">
        <p class="kicker">${esc(t(lang, 'home.storyKicker'))}</p>
        <h2>${esc(t(lang, 'home.storyTitle'))}</h2>
        ${prose(t(lang, 'home.storyBody'))}
        <a class="btn btn-ghost" href="/about">${esc(t(lang, 'home.storyCta'))} ${icon.arrow}</a>
      </div>
    </div>
  </section>

  <section class="section section-alt" id="reviews">
    <div class="wrap">
      ${sectionHead(lang, t(lang, 'home.reviewsTitle'), t(lang, 'home.reviewsSub'))}
      ${reviews.length ? `<div class="grid-reviews">${reviews.map((r) => `<blockquote class="review">
          <div class="stars">${Array.from({ length: r.rating || 5 }).map(() => icon.star).join('')}</div>
          <p>${esc(r.text?.[lang] || r.text?.ar || '')}</p>
          <footer>${esc(r.name)} · ${esc(fmtDate(r.at, lang))}</footer>
        </blockquote>`).join('')}</div>` : `<div class="empty-reviews">
        <div class="stars is-empty">${Array.from({ length: 5 }).map(() => icon.star).join('')}</div>
        <h3>${esc(t(lang, 'home.reviewsEmpty'))}</h3>
        <p>${esc(t(lang, 'home.reviewsEmptySub'))}</p>
      </div>`}
    </div>
  </section>

  <section class="section newsletter">
    <div class="wrap news-grid">
      <div>
        <h2>${esc(t(lang, 'home.newsTitle'))}</h2>
        <p>${esc(t(lang, 'home.newsSub'))}</p>
      </div>
      <form class="news-form" method="post" action="/newsletter" data-newsletter>
        <label class="sr-only" for="news-email">${esc(t(lang, 'home.newsPlaceholder'))}</label>
        <input id="news-email" type="email" name="email" required placeholder="${esc(t(lang, 'home.newsPlaceholder'))}" autocomplete="email">
        <button class="btn btn-primary" type="submit">${esc(t(lang, 'home.newsBtn'))}</button>
      </form>
    </div>
  </section>

  <section class="section section-alt">
    <div class="wrap">
      ${sectionHead(lang, t(lang, 'home.igTitle'), t(lang, 'home.igSub', { handle: ig }), {
        href: `https://instagram.com/${encodeURIComponent(ig)}`, linkLabel: '@' + ig,
      })}
      <div class="ig-grid">
        ${[1, 2, 3, 4, 5, 6].map((n) => `<a class="ig-tile" href="https://instagram.com/${encodeURIComponent(ig)}" target="_blank" rel="noopener" aria-label="Instagram">
          <img src="/img/ig/${n}.png" alt="" loading="lazy" width="900" height="900"><span>${icon.instagram}</span>
        </a>`).join('')}
      </div>
    </div>
  </section>`;

  return layout(ctx, {
    title: '',
    description: lang === 'ar'
      ? 'NOXXO — ستريت وير رجالي مصري. هوديز وتيشيرتات أوفرسايز وخامات تقيلة. شحن لكل مصر والدفع عند الاستلام.'
      : "NOXXO — Egyptian men's streetwear. Hoodies, oversized tees, heavyweight fabrics. Shipping across Egypt, cash on delivery.",
    body,
    active: 'home',
    ogImage: heroProduct?.images?.[0] || '/img/og.png',
    ld: [
      {
        '@context': 'https://schema.org', '@type': 'Organization',
        name: ctx.settings.storeName || 'NOXXO',
        url: `${ctx.origin || ''}/`,
        logo: `${ctx.origin || ''}/img/og.png`,
        sameAs: ctx.settings.instagram ? [`https://instagram.com/${ctx.settings.instagram}`] : [],
      },
      {
        '@context': 'https://schema.org', '@type': 'WebSite',
        name: ctx.settings.storeName || 'NOXXO',
        url: `${ctx.origin || ''}/`,
        inLanguage: lang,
      },
    ],
  });
}

// ---------------------------------------------------------------- shop
export function shop(ctx) {
  const { lang, db, query } = ctx;
  const category = String(query.category || '');
  const size = String(query.size || '');
  const sort = String(query.sort || '');
  const q = String(query.q || '').trim().toLowerCase();

  let items = activeProducts(db);
  if (category) items = items.filter((p) => p.category === category);
  if (size) items = items.filter((p) => (p.sizes || []).some((s) => s.size === size && Number(s.stock) > 0));
  if (q) items = items.filter((p) => `${p.name.ar} ${p.name.en} ${p.code}`.toLowerCase().includes(q));

  if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
  else if (sort === 'best') items.sort((a, b) => (b.badge === 'best') - (a.badge === 'best'));
  else items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const catName = category ? (db.categories.find((c) => c.slug === category)?.name[lang] || '') : '';
  const sizes = [...new Set(activeProducts(db).flatMap((p) => (p.sizes || []).map((s) => s.size)))];

  const body = `
  <div class="wrap">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'nav.shop'), href: '/shop' }].concat(catName ? [{ label: catName }] : []))}
    <header class="page-head">
      <h1>${esc(catName || t(lang, 'shop.title'))}</h1>
      <p>${esc(catName ? t(lang, 'shop.sub') : t(lang, 'shop.sub'))}</p>
    </header>

    <div class="shop-layout">
      <aside class="filters">
        <form method="get" action="/shop" id="filter-form">
          <div class="filter-group">
            <h3>${esc(t(lang, 'shop.category'))}</h3>
            <div class="chips">
              <a class="chip ${!category ? 'is-on' : ''}" href="/shop${qs({ size, sort })}">${esc(t(lang, 'shop.all'))}</a>
              ${db.categories.map((c) => `<a class="chip ${category === c.slug ? 'is-on' : ''}" href="/shop${qs({ category: c.slug, size, sort })}">${esc(c.name[lang])}</a>`).join('')}
            </div>
          </div>
          <div class="filter-group">
            <h3>${esc(t(lang, 'shop.size'))}</h3>
            <div class="chips">
              <a class="chip ${!size ? 'is-on' : ''}" href="/shop${qs({ category, sort })}">${esc(t(lang, 'shop.all'))}</a>
              ${sizes.map((s) => `<a class="chip ${size === s ? 'is-on' : ''}" href="/shop${qs({ category, size: s, sort })}">${esc(s)}</a>`).join('')}
            </div>
          </div>
          <div class="filter-group">
            <h3>${esc(t(lang, 'shop.sort'))}</h3>
            <div class="chips">
              ${[['', 'shop.sortNew'], ['price-asc', 'shop.sortPriceAsc'], ['price-desc', 'shop.sortPriceDesc'], ['best', 'shop.sortBest']].map(([v, k]) => `<a class="chip ${sort === v ? 'is-on' : ''}" href="/shop${qs({ category, size, sort: v })}">${esc(t(lang, k))}</a>`).join('')}
            </div>
          </div>
        </form>
      </aside>

      <div class="shop-main">
        <div class="shop-bar"><span>${esc(t(lang, 'shop.results', { n: items.length }))}</span>
          ${category || size || sort ? `<a class="text-link" href="/shop">${esc(t(lang, 'shop.clear'))}</a>` : ''}
        </div>
        ${items.length ? `<div class="grid-products">${items.map((p) => productCard(p, lang, { eager: true })).join('')}</div>`
          : `<div class="empty-state"><h3>${esc(t(lang, 'shop.noResults'))}</h3><a class="btn btn-primary" href="/shop">${esc(t(lang, 'shop.clear'))}</a></div>`}
      </div>
    </div>
  </div>`;

  return layout(ctx, {
    title: catName || t(lang, 'shop.title'),
    description: lang === 'ar' ? 'كل قطع NOXXO المتاحة دلوقتي.' : 'All NOXXO pieces available now.',
    body, active: 'shop',
  });
}

// ---------------------------------------------------------------- collections
export function collections(ctx) {
  const { lang, db } = ctx;
  const body = `<div class="wrap">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'nav.collections') }])}
    <header class="page-head"><h1>${esc(t(lang, 'home.collectionsTitle'))}</h1><p>${esc(t(lang, 'home.collectionsSub'))}</p></header>
    <div class="grid-collections is-page">
      ${(db.categories || []).map((c) => {
        const count = activeProducts(db).filter((p) => p.category === c.slug).length;
        return `<a class="coll-tile" href="/shop?category=${esc(c.slug)}">
          <img src="${esc(c.image)}" alt="${esc(c.name[lang])}" loading="lazy" width="1200" height="1500">
          <span class="coll-name">${esc(c.name[lang])}</span>
          <span class="coll-count">${esc(t(lang, 'shop.results', { n: count }))}</span>
        </a>`;
      }).join('')}
    </div>
  </div>`;
  return layout(ctx, { title: t(lang, 'home.collectionsTitle'), body, active: 'collections' });
}

// ---------------------------------------------------------------- product
export function product(ctx, p, { error = '' } = {}) {
  const { lang, db } = ctx;
  const cat = db.categories.find((c) => c.slug === p.category);
  const st = stockState(p);
  const images = p.images && p.images.length ? p.images : ['/img/hero.png'];
  const related = activeProducts(db).filter((x) => x.id !== p.id && x.category === p.category)
    .concat(activeProducts(db).filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 4);
  const quote = shipQuote(db, 'Cairo', Number(p.price));
  const hasSizes = (p.sizes || []).length > 1;
  const freeThreshold = Number(ctx.settings.freeShippingThreshold || 0);
  const bundle = pricing.bundleRule(ctx.settings);
  const hl = (p.highlights && (p.highlights[lang] || p.highlights.en)) || [];
  const specs = p.specs || {};
  const askText = lang === 'ar'
    ? `أهلاً NOXXO، عندي سؤال عن ${p.name.ar} (${p.code})`
    : `Hi NOXXO, I have a question about ${p.name.en} (${p.code})`;
  const waHref = whatsappLink(ctx, `${askText} ${ctx.origin || ''}/product/${p.slug}`);

  const ld = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: p.name[lang] || p.name.en,
    description: (hl.length ? hl.join('. ') + '. ' : '') + (p.desc[lang] || p.desc.en),
    sku: p.code,
    brand: { '@type': 'Brand', name: 'NOXXO' },
    image: images.map((i) => `${ctx.origin || ''}${i}`),
    offers: {
      '@type': 'Offer', priceCurrency: 'EGP', price: String(p.price),
      availability: st.total > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${ctx.origin || ''}/product/${p.slug}`,
      itemCondition: 'https://schema.org/NewCondition',
    },
  };
  const ldCrumbs = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t(lang, 'nav.home'), item: `${ctx.origin || ''}/` },
      { '@type': 'ListItem', position: 2, name: t(lang, 'nav.shop'), item: `${ctx.origin || ''}/shop` },
      ...(cat ? [{ '@type': 'ListItem', position: 3, name: cat.name[lang], item: `${ctx.origin || ''}/shop?category=${cat.slug}` }] : []),
      { '@type': 'ListItem', position: cat ? 4 : 3, name: p.name[lang] || p.name.en, item: `${ctx.origin || ''}/product/${p.slug}` },
    ],
  };

  const body = `
  <div class="wrap">
    ${breadcrumbs(lang, [
      { label: t(lang, 'nav.home'), href: '/' },
      { label: t(lang, 'nav.shop'), href: '/shop' },
      ...(cat ? [{ label: cat.name[lang], href: `/shop?category=${cat.slug}` }] : []),
      { label: p.name[lang] || p.name.en },
    ])}

    <div class="product-layout">
      <div class="gallery">
        <div class="gallery-main"><img id="gallery-main" src="${esc(images[0])}" alt="${esc(p.name[lang] || p.name.en)}" width="1200" height="1600"></div>
        <div class="gallery-thumbs">
          ${images.map((src, i) => `<button type="button" class="thumb ${i === 0 ? 'is-on' : ''}" data-gallery="${esc(src)}" aria-label="${esc(p.name[lang])} ${i + 1}"><img src="${esc(src)}" alt="" loading="lazy" width="1200" height="1600"></button>`).join('')}
        </div>
      </div>

      <div class="product-info">
        <p class="p-code">${esc(p.code)}${p.placeholder ? ` · <span class="ph-flag">${esc(t(lang, 'product.placeholderNote'))}</span>` : ''}</p>
        <h1>${esc(p.name[lang] || p.name.en)}</h1>
        <div class="p-price-row">
          ${priceBlock(p, lang, { large: true })}
          <span class="cod-chip">${icon.check}${esc(t(lang, 'common.cod'))}</span>
        </div>
        ${hl.length ? `<ul class="p-highlights">${hl.map((h) => `<li>${icon.check}<span>${esc(h)}</span></li>`).join('')}</ul>` : ''}
        <p class="p-desc">${esc(p.desc[lang] || p.desc.en)}</p>
        ${bundle.enabled ? `<p class="bundle-note">${icon.star}<span>${esc(t(lang, 'product.bundleDone', { qty: bundle.qty, percent: bundle.percent }))}</span></p>` : ''}
        ${waHref ? `<a class="wa-inline" href="${esc(waHref)}" target="_blank" rel="noopener">${icon.whatsapp}<span>${esc(t(lang, 'product.askWhats'))}</span></a>` : ''}

        ${error ? `<p class="form-error">${esc(error === 'size' ? t(lang, 'product.pickSize') : error === 'color' ? t(lang, 'product.pickColor') : error)}</p>` : ''}

        <form method="post" action="/cart/add" class="buy-form" id="buy-form" data-buy-form data-pick-size="${esc(t(lang, 'product.pickSize'))}" data-added="${esc(t(lang, 'product.added'))}">
          <input type="hidden" name="id" value="${esc(p.id)}">

          ${(p.colors || []).length ? `<div class="opt-block">
            <div class="opt-head"><span>${esc(t(lang, 'product.colors'))}</span></div>
            <div class="swatches">
              ${p.colors.map((c, i) => `<label class="swatch">
                <input type="radio" name="color" value="${esc(c.hex)}" ${i === 0 ? 'checked' : ''}>
                <span class="swatch-dot" style="background:${esc(c.hex)}"></span>
                <span class="swatch-name">${esc(c[lang] || c.en)}</span>
              </label>`).join('')}
            </div>
          </div>` : ''}

          ${hasSizes ? `<div class="opt-block">
            <div class="opt-head">
              <span>${esc(t(lang, 'product.sizes'))}</span>
              <a class="text-link small" href="/size-guide">${esc(t(lang, 'product.sizeGuide'))}</a>
            </div>
            <div class="size-chips">
              ${p.sizes.map((s) => `<label class="size-chip ${Number(s.stock) <= 0 ? 'is-out' : ''}">
                <input type="radio" name="size" value="${esc(s.size)}" ${Number(s.stock) <= 0 ? 'disabled' : ''} required>
                <span>${esc(s.size)}</span>
                ${Number(s.stock) <= 0 ? `<em>${esc(t(lang, 'product.soldOutSize'))}</em>` : ''}
              </label>`).join('')}
            </div>
          </div>` : `<input type="hidden" name="size" value="${esc(p.sizes[0]?.size || 'ONE')}">`}

          <div class="opt-block">
            <div class="opt-head"><span>${esc(t(lang, 'common.qty'))}</span></div>
            <div class="qty">
              <button type="button" data-qty="-1" aria-label="−">−</button>
              <input type="number" name="qty" value="1" min="1" max="20" inputmode="numeric">
              <button type="button" data-qty="1" aria-label="+">+</button>
            </div>
          </div>

          <div class="buy-actions">
            <button class="btn btn-primary btn-lg" type="submit" ${st.total <= 0 ? 'disabled' : ''}>${esc(st.total <= 0 ? t(lang, 'common.outOfStock') : t(lang, 'common.addToCart'))}</button>
            <button class="btn btn-outline btn-lg" type="submit" name="buy" value="1" ${st.total <= 0 ? 'disabled' : ''}>${esc(t(lang, 'common.buyNow'))}</button>
          </div>
        </form>

        <ul class="p-notes">
          <li>${icon.truck}<span>${esc(t(lang, 'product.codNote'))}</span></li>
          <li>${icon.shield}<span>${esc(t(lang, 'product.secure'))}</span></li>
          <li>${icon.refresh}<span>${esc(t(lang, 'page.returns.lead'))}</span></li>
          ${freeThreshold ? `<li>${icon.star}<span>${esc(t(lang, 'cart.freeShipNote', { amount: money(freeThreshold, lang) }))}</span></li>` : ''}
        </ul>

        <div class="p-stock ${st.state}">
          ${st.state === 'out' ? esc(t(lang, 'common.outOfStock')) : st.state === 'low' ? esc(t(lang, 'product.onlyLeft', { n: st.total })) : esc(t(lang, 'product.inStockN', { n: st.total }))}
        </div>

        <div class="accordions">
          <details><summary>${esc(t(lang, 'product.details'))}</summary><div class="acc-body">
            ${Object.keys(specs).length ? `<dl class="spec-list">
              ${specs.fabric ? `<div><dt>${esc(t(lang, 'product.fabric'))}</dt><dd>${esc(specs.fabric[lang] || specs.fabric.en)}</dd></div>` : ''}
              ${specs.fit ? `<div><dt>${esc(t(lang, 'product.fit'))}</dt><dd>${esc(specs.fit[lang] || specs.fit.en)}</dd></div>` : ''}
              ${specs.care ? `<div><dt>${esc(t(lang, 'product.care'))}</dt><dd>${esc(specs.care[lang] || specs.care.en)}</dd></div>` : ''}
            </dl>` : ''}
            <p>${esc(t(lang, 'product.code'))}: ${esc(p.code)}</p>
            <p class="muted">${esc(t(lang, 'product.placeholderNote'))}</p></div></details>
          <details><summary>${esc(t(lang, 'product.shippingTab'))}</summary><div class="acc-body">
            <p>${esc(t(lang, 'page.shipping.lead'))}</p><p>${esc(t(lang, 'page.shipping.notes'))}</p>
            <p><a class="text-link" href="/returns">${esc(t(lang, 'page.returns.title'))}</a></p></div></details>
          <details><summary>${esc(t(lang, 'product.sizeGuide'))}</summary><div class="acc-body">${sizeTable(lang)}</div></details>
        </div>
      </div>
    </div>

    <section class="section">
      ${sectionHead(lang, t(lang, 'product.completeLook'))}
      <div class="grid-products">${related.map((r) => productCard(r, lang)).join('')}</div>
    </section>
  </div>

  ${st.total > 0 ? `<div class="sticky-buy" data-sticky-buy>
    <div class="sb-info"><b>${esc(p.name[lang] || p.name.en)}</b><span>${esc(money(p.price, lang))}</span></div>
    <button class="btn btn-primary" type="submit" form="buy-form">${esc(t(lang, 'common.addToCart'))}</button>
  </div>` : ''}`;

  return layout(ctx, {
    title: p.name[lang] || p.name.en,
    description: (hl.length ? hl.join(' · ') + '. ' : '') + (p.desc[lang] || p.desc.en || '').slice(0, 140),
    body,
    active: 'shop',
    bodyClass: 'page-product',
    ogImage: images[0],
    ld: [ld, ldCrumbs],
  });
}

// ---------------------------------------------------------------- cart
export function cartPage(ctx) {
  const { lang, db, cart } = ctx;
  const { lines, dropped } = cartlib.resolve(db, cart);
  const price = pricing.compute(db, ctx.settings, lines, { code: ctx.discountCode || '' });
  const { subtotal, bundle, coupon, couponAmount } = price;
  const threshold = price.freeShipThreshold;
  const remaining = price.freeShipRemaining;
  const pct = threshold ? Math.min(100, Math.round((subtotal / threshold) * 100)) : 100;
  const couponMsg = String(ctx.query.coupon || '');
  const couponText = couponMsg === 'ok' ? t(lang, 'cart.couponOk', { code: coupon.code })
    : couponMsg === 'min' ? t(lang, 'cart.couponMin', { amount: money(Number(ctx.query.min || 0), lang) })
      : couponMsg === 'used' ? t(lang, 'cart.couponUsed')
        : couponMsg === 'invalid' ? t(lang, 'cart.couponInvalid') : '';

  const body = `<div class="wrap">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'cart.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'cart.title'))}</h1></header>

    ${dropped.length ? `<p class="notice">${esc(lang === 'ar' ? 'بعض القطع اتشالت من السلة لأنها خلصت.' : 'Some items were removed because they sold out.')}</p>` : ''}
    ${couponText ? `<p class="notice ${couponMsg === 'ok' ? '' : 'error'}">${esc(couponText)}</p>` : ''}

    ${lines.length === 0 ? `<div class="empty-state">
        <h3>${esc(t(lang, 'cart.empty'))}</h3><p>${esc(t(lang, 'cart.emptySub'))}</p>
        <a class="btn btn-primary" href="/shop">${esc(t(lang, 'common.continue'))}</a>
      </div>` : `
    <div class="cart-layout">
      <div class="cart-lines">
        ${lines.map((l) => `<div class="cart-line">
          <a class="cl-img" href="/product/${esc(l.product.slug)}"><img src="${esc(l.product.images?.[0] || '')}" alt="${esc(l.product.name[lang])}" width="1200" height="1600"></a>
          <div class="cl-info">
            <a class="cl-name" href="/product/${esc(l.product.slug)}">${esc(l.product.name[lang])}</a>
            <p class="cl-meta">${esc(l.product.code)} · ${esc(sizeLabel(lang, l.size))}${l.color ? ` · <span class="dot inline" style="background:${esc(l.color)}"></span>` : ''}</p>
            <p class="cl-price">${esc(money(l.product.price, lang))}</p>
            <div class="cl-actions">
              <form method="post" action="/cart/update" class="qty-form">
                <input type="hidden" name="key" value="${esc(l.key)}">
                <div class="qty qty-sm">
                  <button type="button" data-qty="-1" aria-label="−">−</button>
                  <input type="number" name="qty" value="${l.qty}" min="1" max="${Math.max(1, l.stock)}" inputmode="numeric">
                  <button type="button" data-qty="1" aria-label="+">+</button>
                </div>
                <button class="link-btn" type="submit">${esc(lang === 'ar' ? 'تحديث' : 'Update')}</button>
              </form>
              <form method="post" action="/cart/remove">
                <input type="hidden" name="key" value="${esc(l.key)}">
                <button class="link-btn muted" type="submit">${esc(t(lang, 'cart.remove'))}</button>
              </form>
            </div>
          </div>
          <div class="cl-total">${esc(money(l.lineTotal, lang))}</div>
        </div>`).join('')}
      </div>

      <aside class="summary">
        <h2>${esc(t(lang, 'cart.summary'))}</h2>
        <dl>
          <div><dt>${esc(t(lang, 'common.subtotal'))}</dt><dd>${esc(money(subtotal, lang))}</dd></div>
          ${bundle.amount ? `<div class="sum-bundle"><dt>${esc(t(lang, 'cart.bundleLine', { qty: bundle.qty, percent: bundle.percent }))}</dt><dd>−${esc(money(bundle.amount, lang))}</dd></div>` : ''}
          ${couponAmount ? `<div class="sum-coupon"><dt>${esc(t(lang, 'common.discount'))} (${esc(coupon.code)})</dt><dd>−${esc(money(couponAmount, lang))}</dd></div>` : ''}
          <div><dt>${esc(t(lang, 'common.shipping'))}</dt><dd class="muted">${esc(t(lang, 'cart.shippingAtCheckout'))}</dd></div>
          <div class="sum-total"><dt>${esc(t(lang, 'common.total'))}</dt><dd>${esc(money(price.total, lang))}</dd></div>
        </dl>
        ${threshold ? `<div class="ship-progress">
          <div class="bar"><span style="width:${pct}%"></span></div>
          <p>${esc(remaining > 0 ? t(lang, 'cart.freeShipProgress', { amount: money(remaining, lang) }) : t(lang, 'cart.freeShipDone'))}</p>
        </div>` : ''}
        ${bundle.enabled ? `<div class="ship-progress bundle-progress">
          <div class="bar"><span style="width:${bundle.applied ? 100 : Math.min(100, Math.round((price.count / bundle.qty) * 100))}%"></span></div>
          <p>${esc(bundle.applied ? t(lang, 'cart.bundleDone', { percent: bundle.percent }) : t(lang, 'cart.bundleProgress', { n: bundle.remaining, percent: bundle.percent }))}</p>
        </div>` : ''}
        <form class="coupon-form" method="post" action="/cart/coupon">
          <label for="coupon">${esc(t(lang, 'cart.coupon'))}</label>
          <div class="coupon-row">
            <input id="coupon" name="code" value="${esc(coupon.code || '')}" placeholder="NOXXO10" autocomplete="off" dir="ltr">
            <button class="btn btn-outline" type="submit">${esc(t(lang, 'cart.couponApply'))}</button>
          </div>
          ${couponAmount ? `<button class="link-btn muted" type="submit" name="remove" value="1">${esc(t(lang, 'cart.couponRemove'))}</button>` : ''}
        </form>
        <a class="btn btn-primary btn-lg btn-block" href="/checkout">${esc(t(lang, 'cart.checkout'))}</a>
        <a class="btn btn-ghost btn-block" href="/shop">${esc(t(lang, 'common.continue'))}</a>
        <p class="muted small">${esc(t(lang, 'cart.note'))}</p>
        ${trustRow(lang)}
      </aside>
    </div>`}
  </div>`;

  return layout(ctx, { title: t(lang, 'cart.title'), body, active: 'shop' });
}

// ---------------------------------------------------------------- checkout
export function checkout(ctx, { values = {}, errors = {} } = {}) {
  const { lang, db, settings, cart } = ctx;
  const { lines } = cartlib.resolve(db, cart);
  const govs = shipList(db).filter((z) => z.active);
  const selectedGov = values.gov || '';
  const price = pricing.compute(db, settings, lines, { gov: selectedGov, code: ctx.discountCode || '' });
  const subtotal = price.subtotal;
  const quote = price.quote;
  const shipping = price.shipping;
  const total = price.total;
  const { bundle, coupon, couponAmount } = price;
  const online = ctx.onlineStatus;

  if (!lines.length) {
    return layout(ctx, {
      title: t(lang, 'checkout.title'),
      body: `<div class="wrap"><div class="empty-state"><h3>${esc(t(lang, 'cart.empty'))}</h3>
        <a class="btn btn-primary" href="/shop">${esc(t(lang, 'common.continue'))}</a></div></div>`,
    });
  }

  const err = (k) => (errors[k] ? `<span class="field-err">${esc(errors[k])}</span>` : '');

  const body = `<div class="wrap">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'cart.title'), href: '/cart' }, { label: t(lang, 'checkout.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'checkout.title'))}</h1><p>${esc(t(lang, 'checkout.sub'))}</p></header>

    ${Object.keys(errors).length ? `<p class="notice error">${esc(t(lang, 'checkout.errGeneric'))}</p>` : ''}

    <form method="post" action="/checkout" class="checkout-layout" id="checkout-form" data-checkout data-subtotal="${subtotal}" data-discount="${price.bundle.amount + couponAmount}" data-threshold="${Number(ctx.settings.freeShippingThreshold||0)}" data-currency="${lang === 'ar' ? 'ج.م' : 'EGP'}" data-free="${esc(t(lang, 'common.free'))}" data-at-checkout="${esc(t(lang, 'cart.shippingAtCheckout'))}" data-days-text="${esc(t(lang, 'checkout.deliveryDays', { days: '__D__' }))}">
      <input type="hidden" name="discount" value="${esc(ctx.discountCode || '')}">
      <div class="checkout-form">
        <fieldset>
          <legend>${esc(t(lang, 'checkout.contact'))}</legend>
          <div class="field">
            <label for="f-name">${esc(t(lang, 'checkout.name'))}</label>
            <input id="f-name" name="name" required autocomplete="name" value="${esc(values.name || '')}" placeholder="${esc(lang === 'ar' ? 'محمد أحمد' : 'Mohamed Ahmed')}">
            ${err('name')}
          </div>
          <div class="field">
            <label for="f-phone">${esc(t(lang, 'checkout.phone'))}</label>
            <input id="f-phone" name="phone" required inputmode="tel" autocomplete="tel" value="${esc(values.phone || '')}" placeholder="01012345678">
            <span class="field-hint">${esc(t(lang, 'checkout.phoneHint'))}</span>
            ${err('phone')}
          </div>
        </fieldset>

        <fieldset>
          <legend>${esc(lang === 'ar' ? 'عنوان التوصيل' : 'Delivery address')}</legend>
          <div class="field-row">
            <div class="field">
              <label for="f-gov">${esc(t(lang, 'checkout.gov'))}</label>
              <select id="f-gov" name="gov" required data-gov-select>
                <option value="">${esc(t(lang, 'checkout.govPlaceholder'))}</option>
                ${govs.map((z) => `<option value="${esc(z.key)}" data-fee="${z.fee}" data-days="${z.days}" ${selectedGov === z.key ? 'selected' : ''}>${esc(z.gov[lang])}</option>`).join('')}
              </select>
              ${err('gov')}
            </div>
            <div class="field">
              <label for="f-city">${esc(t(lang, 'checkout.city'))}</label>
              <input id="f-city" name="city" required autocomplete="address-level2" value="${esc(values.city || '')}" placeholder="${esc(t(lang, 'checkout.cityHint'))}">
              ${err('city')}
            </div>
          </div>
          <div class="field">
            <label for="f-address">${esc(t(lang, 'checkout.address'))}</label>
            <textarea id="f-address" name="address" required rows="3" autocomplete="street-address" placeholder="${esc(t(lang, 'checkout.addressHint'))}">${esc(values.address || '')}</textarea>
            ${err('address')}
          </div>
          <div class="field">
            <label for="f-notes">${esc(t(lang, 'checkout.notes'))} <span class="muted">(${esc(t(lang, 'common.optional'))})</span></label>
            <textarea id="f-notes" name="notes" rows="2" placeholder="${esc(t(lang, 'checkout.notesHint'))}">${esc(values.notes || '')}</textarea>
          </div>
        </fieldset>

        <fieldset>
          <legend>${esc(t(lang, 'checkout.payment'))}</legend>
          <label class="pay-option ${settings.codEnabled === false ? 'is-disabled' : ''}">
            <input type="radio" name="payment" value="cod" ${settings.codEnabled === false ? 'disabled' : 'checked'}>
            <span class="pay-body"><strong>${esc(t(lang, 'checkout.cod'))}</strong><em>${esc(t(lang, 'checkout.codDesc'))}</em></span>
          </label>
          <label class="pay-option is-disabled">
            <input type="radio" name="payment" value="online" disabled>
            <span class="pay-body"><strong>${esc(t(lang, 'checkout.online'))}</strong><em>${esc(online && online.live ? t(lang, 'checkout.onlineDesc') : t(lang, 'checkout.onlineOff'))}</em></span>
          </label>
          <p class="cod-note">${icon.check}<span>${esc(t(lang, 'order.codNote'))}</span></p>
        </fieldset>

        <button class="btn btn-primary btn-lg btn-block" type="submit">${esc(t(lang, 'checkout.place'))}</button>
        <p class="muted small center">${esc(t(lang, 'checkout.agree'))}</p>
        ${(() => {
    const href = whatsappLink(ctx, lang === 'ar' ? 'أهلاً NOXXO، محتاج مساعدة في الأوردر' : 'Hi NOXXO, I need help with my order');
    return href ? `<p class="center"><a class="wa-inline" href="${esc(href)}" target="_blank" rel="noopener">${icon.whatsapp}<span>${esc(t(lang, 'checkout.helpWhats'))}</span></a></p>` : '';
  })()}
      </div>

      <aside class="summary">
        <h2>${esc(t(lang, 'checkout.summary'))}</h2>
        <ul class="sum-lines">
          ${lines.map((l) => `<li>
            <img src="${esc(l.product.images?.[0] || '')}" alt="" width="1200" height="1600">
            <span class="sl-name">${esc(l.product.name[lang])}<em>${esc(sizeLabel(lang, l.size))} × ${l.qty}</em></span>
            <span class="sl-price">${esc(money(l.lineTotal, lang))}</span>
          </li>`).join('')}
        </ul>
        <dl>
          <div><dt>${esc(t(lang, 'common.subtotal'))}</dt><dd>${esc(money(subtotal, lang))}</dd></div>
          ${bundle.amount ? `<div><dt>${esc(t(lang, 'cart.bundleLine', { qty: bundle.qty, percent: bundle.percent }))}</dt><dd>−${esc(money(bundle.amount, lang))}</dd></div>` : ''}
          ${couponAmount ? `<div><dt>${esc(t(lang, 'common.discount'))} (${esc(coupon.code)})</dt><dd>−${esc(money(couponAmount, lang))}</dd></div>` : ''}
          <div><dt>${esc(selectedGov ? t(lang, 'checkout.shippingTo', { gov: (quote && quote.ok ? quote.gov[lang] : selectedGov) }) : t(lang, 'common.shipping'))}</dt>
            <dd data-ship-fee>${selectedGov && quote && quote.ok ? esc(quote.fee === 0 ? t(lang, 'common.free') : money(quote.fee, lang)) : esc(t(lang, 'cart.shippingAtCheckout'))}</dd></div>
          <div class="sum-total"><dt>${esc(t(lang, 'common.total'))}</dt><dd data-total>${esc(money(total, lang))}</dd></div>
        </dl>
        <p class="muted small" data-ship-days>${selectedGov && quote && quote.ok ? esc(t(lang, 'checkout.deliveryDays', { days: quote.days })) : ''}</p>
        <p class="muted small">${esc(t(lang, 'checkout.demoNote'))}</p>
        ${trustRow(lang)}
      </aside>
    </form>
    <div class="checkout-mobile-bar">
      <span class="cmb-total"><b data-total-mirror>${esc(money(total, lang))}</b><em>${esc(t(lang, 'common.total'))}</em></span>
      <button class="btn btn-primary" type="submit" form="checkout-form">${esc(t(lang, 'checkout.place'))}</button>
    </div>
  </div>`;

  return layout(ctx, { title: t(lang, 'checkout.title'), body, bodyClass: 'page-checkout', noindex: true });
}

// ---------------------------------------------------------------- order
export function orderPage(ctx, order) {
  const { lang } = ctx;
  const statuses = ['pending', 'confirmed', 'packed', 'shipped', 'delivered'];
  const currentIdx = statuses.indexOf(order.status);
  const steps = statuses.map((s, i) => {
    const done = currentIdx >= 0 ? i <= currentIdx : false;
    return `<li class="${done ? 'is-done' : ''} ${order.status === s ? 'is-current' : ''}">
      <span class="tl-dot">${done ? icon.check : ''}</span>
      <strong>${esc(t(lang, `status.${s}`))}</strong>
      <em>${esc(t(lang, `status.${s}Desc`))}</em>
    </li>`;
  }).join('');

  const body = `<div class="wrap">
    <div class="order-head">
      <div class="ok-badge">${icon.check}</div>
      <h1>${esc(t(lang, 'order.thanks'))}</h1>
      <p>${esc(t(lang, 'order.thanksSub', { phone: order.customer.phone }))}</p>
      <p class="order-number">${esc(t(lang, 'order.number'))}: <b>${esc(order.number)}</b></p>
      <p class="muted small">${esc(t(lang, 'order.keepLink'))}</p>
    </div>

    ${order.payment?.method === 'cod' ? `<p class="cod-note center">${icon.check}<span>${esc(t(lang, 'order.codNote'))}</span></p>` : ''}
    ${(() => {
    const href = whatsappLink(ctx, `${lang === 'ar' ? 'أهلاً NOXXO، محتاج مساعدة في الأوردر' : 'Hi NOXXO, I need help with order'} ${order.number}`);
    return href ? `<p class="center"><a class="wa-inline" href="${esc(href)}" target="_blank" rel="noopener">${icon.whatsapp}<span>${esc(t(lang, 'order.helpWhats'))}</span></a></p>` : '';
  })()}

    ${['cancelled', 'returned'].includes(order.status) ? `<p class="notice error">${esc(t(lang, `status.${order.status}`))} — ${esc(t(lang, `status.${order.status}Desc`))}</p>` : `
    <ol class="timeline">${steps}</ol>`}

    <div class="order-grid">
      <div class="order-items card">
        <h2>${esc(t(lang, 'order.items'))}</h2>
        <ul class="sum-lines">
          ${order.items.map((it) => `<li>
            <img src="${esc(it.image || '')}" alt="" width="1200" height="1600">
            <span class="sl-name">${esc(it.name[lang] || it.name.en)}<em>${esc(sizeLabel(lang, it.size))} · ${esc(it.colorName?.[lang] || '')} · ×${it.qty}</em></span>
            <span class="sl-price">${esc(money(it.price * it.qty, lang))}</span>
          </li>`).join('')}
        </ul>
        <dl>
          <div><dt>${esc(t(lang, 'common.subtotal'))}</dt><dd>${esc(money(order.subtotal, lang))}</dd></div>
          <div><dt>${esc(t(lang, 'common.shipping'))} · ${esc(order.customer.gov)}</dt><dd>${esc(order.shipping === 0 ? t(lang, 'common.free') : money(order.shipping, lang))}</dd></div>
          ${order.discount && order.discount.amount ? `<div><dt>${esc(t(lang, 'common.discount'))} (${esc(order.discount.code)})</dt><dd>−${esc(money(order.discount.amount, lang))}</dd></div>` : ''}
          <div class="sum-total"><dt>${esc(t(lang, 'common.total'))}</dt><dd>${esc(money(order.total, lang))}</dd></div>
        </dl>
        ${order.payment.method === 'cod' ? `<p class="due">${esc(t(lang, 'order.totalDue'))}: <b>${esc(money(order.total, lang))}</b></p>` : ''}
      </div>

      <div class="order-side">
        <div class="card">
          <h2>${esc(t(lang, 'order.deliverTo'))}</h2>
          <p><b>${esc(order.customer.name)}</b><br>${esc(order.customer.phone)}<br>
          ${esc(order.customer.address)}<br>${esc(order.customer.city)}، ${esc(order.customer.gov)}</p>
          ${order.customer.notes ? `<p class="muted">${esc(t(lang, 'order.notes'))}: ${esc(order.customer.notes)}</p>` : ''}
        </div>
        <div class="card">
          <h2>${esc(t(lang, 'order.payment'))}</h2>
          <p>${esc(t(lang, order.payment.method === 'cod' ? 'payment.cod' : 'payment.online'))}
          <br><span class="muted">${esc(t(lang, order.payment.status === 'paid' ? 'payment.paid' : 'payment.unpaid'))}</span></p>
          <p class="muted small">${esc(fmtDateTime(order.createdAt, lang))}</p>
        </div>
        ${ctx.settings.whatsapp ? `<a class="btn btn-ghost btn-block" href="https://wa.me/${esc(String(ctx.settings.whatsapp).replace(/[^\d]/g, ''))}?text=${encodeURIComponent(order.number)}" target="_blank" rel="noopener">${icon.whatsapp} ${esc(t(lang, 'order.whatsapp'))}</a>` : ''}
        <a class="btn btn-ghost btn-block" href="/track">${esc(t(lang, 'order.trackCta'))}</a>
      </div>
    </div>
  </div>`;

  return layout(ctx, { title: `${t(lang, 'order.thanks')} — ${order.number}`, body });
}

// ---------------------------------------------------------------- track
export function trackPage(ctx, { order = null, error = '' } = {}) {
  const { lang } = ctx;
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'track.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'track.title'))}</h1><p>${esc(t(lang, 'track.sub'))}</p></header>
    <form method="post" action="/track" class="card track-form">
      <div class="field"><label for="t-num">${esc(t(lang, 'track.number'))}</label>
        <input id="t-num" name="number" required placeholder="NX-2026-0001" value="${esc(ctx.body?.number || '')}"></div>
      <div class="field"><label for="t-phone">${esc(t(lang, 'track.phone'))}</label>
        <input id="t-phone" name="phone" required inputmode="tel" placeholder="01012345678"></div>
      <button class="btn btn-primary btn-block" type="submit">${esc(t(lang, 'track.btn'))}</button>
      ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
    </form>
    ${order ? `<div class="track-result card">
      <p class="muted small">${esc(order.number)} · ${esc(fmtDateTime(order.createdAt, lang))}</p>
      <h2>${esc(t(lang, `status.${order.status}`))}</h2>
      <p>${esc(t(lang, `status.${order.status}Desc`))}</p>
      <a class="text-link" href="/order/${esc(order.number)}?t=${esc(order.token)}">${esc(lang === 'ar' ? 'افتح تفاصيل الأوردر' : 'Open order details')} ${icon.arrow}</a>
    </div>` : ''}
  </div>`;
  return layout(ctx, { title: t(lang, 'track.title'), body });
}

// ---------------------------------------------------------------- static pages
function sizeTable(lang) {
  const rows = [
    ['S', 104, 68, 46], ['M', 110, 70, 48], ['L', 116, 72, 50], ['XL', 122, 74, 52], ['XXL', 128, 76, 54],
  ];
  return `<table class="size-table"><thead><tr>
    <th>${esc(t(lang, 'page.size.col1'))}</th><th>${esc(t(lang, 'page.size.col2'))}</th>
    <th>${esc(t(lang, 'page.size.col3'))}</th><th>${esc(t(lang, 'page.size.col4'))}</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>`;
}

export function sizeGuide(ctx) {
  const { lang } = ctx;
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.size.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.size.title'))}</h1><p>${esc(t(lang, 'page.size.lead'))}</p></header>
    <div class="card">${sizeTable(lang)}<p class="muted small">${esc(t(lang, 'page.size.note'))}</p></div>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.size.title'), body });
}

export function shippingPage(ctx) {
  const { lang, db } = ctx;
  const zones = shipList(db).filter((z) => z.active);
  const threshold = Number(ctx.settings.freeShippingThreshold || 0);
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.shipping.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.shipping.title'))}</h1><p>${esc(t(lang, 'page.shipping.lead'))}</p></header>
    ${threshold ? `<p class="notice">${esc(t(lang, 'page.shipping.freeNote', { amount: money(threshold, lang) }))}</p>` : ''}
    <div class="card">
      <table class="size-table ship-table"><thead><tr>
        <th>${esc(t(lang, 'page.shipping.tableGov'))}</th><th>${esc(t(lang, 'page.shipping.tableFee'))}</th><th>${esc(t(lang, 'page.shipping.tableDays'))}</th>
      </tr></thead><tbody>
        ${zones.map((z) => `<tr><td>${esc(z.gov[lang])}</td><td>${esc(money(z.fee, lang))}</td><td>${esc(t(lang, 'page.shipping.days', { n: z.days }))}</td></tr>`).join('')}
      </tbody></table>
      <p class="muted small">${esc(t(lang, 'page.shipping.notes'))}</p>
    </div>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.shipping.title'), body });
}

export function aboutPage(ctx) {
  const { lang } = ctx;
  const body = `<div class="wrap">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.about.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.about.title'))}</h1></header>
    <div class="about-grid">
      <div class="about-copy">
        <p class="lead">${esc(t(lang, 'page.about.lead'))}</p>
        ${prose(t(lang, 'page.about.body1'))}
        ${prose(t(lang, 'page.about.body2'))}
        ${prose(t(lang, 'page.about.body3'))}
        <a class="btn btn-primary" href="/shop">${esc(t(lang, 'page.about.cta'))} ${icon.arrow}</a>
      </div>
      <div class="about-media"><img src="/img/story.png" alt="NOXXO" width="1200" height="1400"></div>
    </div>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.about.title'), body, active: 'about' });
}

export function returnsPage(ctx) {
  const { lang } = ctx;
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.returns.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.returns.title'))}</h1><p>${esc(t(lang, 'page.returns.lead'))}</p></header>
    <div class="card prose">${prose(t(lang, 'page.returns.body'))}
      <h2>${esc(t(lang, 'page.returns.howTitle'))}</h2>${prose(t(lang, 'page.returns.how'))}
      ${prose(t(lang, 'page.returns.codNote'))}</div>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.returns.title'), body });
}

export function privacyPage(ctx) {
  const { lang } = ctx;
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.privacy.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.privacy.title'))}</h1></header>
    <div class="card prose">${prose(t(lang, 'page.privacy.body'))}</div>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.privacy.title'), body });
}

export function termsPage(ctx) {
  const { lang } = ctx;
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.terms.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.terms.title'))}</h1></header>
    <div class="card prose">${prose(t(lang, 'page.terms.body'))}</div>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.terms.title'), body });
}

export function contactPage(ctx) {
  const { lang, settings } = ctx;
  const wa = String(settings.whatsapp || '').replace(/[^\d]/g, '');
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.contact.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.contact.title'))}</h1><p>${esc(t(lang, 'page.contact.lead'))}</p></header>
    <div class="contact-grid">
      ${wa ? `<a class="card contact-card" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${icon.whatsapp}<strong>${esc(t(lang, 'page.contact.whatsapp'))}</strong><span dir="ltr">+${esc(wa)}</span></a>` : ''}
      ${settings.email ? `<a class="card contact-card" href="mailto:${esc(settings.email)}">${icon.mail}<strong>${esc(t(lang, 'page.contact.email'))}</strong><span>${esc(settings.email)}</span></a>` : ''}
      ${settings.instagram ? `<a class="card contact-card" href="https://instagram.com/${esc(settings.instagram)}" target="_blank" rel="noopener">${icon.instagram}<strong>${esc(t(lang, 'page.contact.instagram'))}</strong><span>@${esc(settings.instagram)}</span></a>` : ''}
    </div>
    <p class="muted">${esc(t(lang, 'page.contact.hours'))}</p>
    ${!wa && !settings.email ? `<p class="notice">${esc(lang === 'ar' ? 'أضف رقم واتساب والإيميل من لوحة التحكم عشان تظهر هنا.' : 'Add a WhatsApp number and email in the dashboard to show them here.')}</p>` : ''}
  </div>`;
  return layout(ctx, { title: t(lang, 'page.contact.title'), body });
}

export function faqPage(ctx) {
  const { lang } = ctx;
  const items = [1, 2, 3, 4, 5, 6].map((i) => `<details class="faq-item" ${i === 1 ? 'open' : ''}>
    <summary>${esc(t(lang, `faq.q${i}`))}</summary>
    <div class="acc-body">${esc(t(lang, `faq.a${i}`, { amount: money(ctx.settings.freeShippingThreshold || 0, lang) }))}</div>
  </details>`).join('');
  const body = `<div class="wrap narrow">
    ${breadcrumbs(lang, [{ label: t(lang, 'nav.home'), href: '/' }, { label: t(lang, 'page.faq.title') }])}
    <header class="page-head"><h1>${esc(t(lang, 'page.faq.title'))}</h1></header>
    <div class="accordions">${items}</div>
    <p class="center"><a class="text-link" href="/contact">${esc(t(lang, 'page.faq.more'))} ${icon.arrow}</a></p>
  </div>`;
  return layout(ctx, { title: t(lang, 'page.faq.title'), body });
}

export function notFound(ctx) {
  const { lang } = ctx;
  const body = `<div class="wrap narrow center">
    <header class="page-head"><h1>404</h1><p>${esc(t(lang, 'err.404'))}</p></header>
    <p class="muted">${esc(t(lang, 'err.404sub'))}</p>
    <a class="btn btn-primary" href="/">${esc(t(lang, 'common.backHome'))}</a>
  </div>`;
  return layout(ctx, { title: t(lang, 'err.404'), body });
            }
