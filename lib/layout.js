// HTML shell, header, footer and shared components.
import { esc, money } from './util.js';
import { t } from './i18n.js';

export const icon = {
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 5h2l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.55L21 8H6"/><circle cx="10" cy="21" r="1.3"/><circle cx="18" cy="21" r="1.3"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 7h11v10H2zM13 10h4.5l3.5 3.5V17h-8z"/><circle cx="6" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3l7 3v6c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A9.9 9.9 0 1 0 12 2m0 1.8a8.1 8.1 0 1 1-4.1 15.1l-.4-.2-3 .8.8-2.9-.2-.4A8.1 8.1 0 0 1 12 3.8m-3.6 4c-.2 0-.5.1-.7.4s-.9.9-.9 2.1.9 2.4 1 2.6 1.8 2.9 4.4 4c2.1.9 2.6.7 3.1.7s1.6-.6 1.8-1.3.2-1.2.2-1.3-.2-.2-.4-.3l-1.8-.9c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-1.9-1.2 7.4 7.4 0 0 1-1.3-1.7c-.1-.2 0-.3.1-.4l.4-.5.3-.5v-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M3 6.5l9 6 9-6"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
};

export function urlLang(lang, path) {
  return `/${path.replace(/^\//, '')}`;
}

export function navItems(lang) {
  return [
    { href: '/shop?sort=new', label: t(lang, 'nav.new'), key: 'new' },
    { href: '/shop', label: t(lang, 'nav.shop'), key: 'shop' },
    { href: '/collections', label: t(lang, 'nav.collections'), key: 'collections' },
    { href: '/about', label: t(lang, 'nav.about'), key: 'about' },
    { href: '/size-guide', label: t(lang, 'nav.sizeGuide'), key: 'size' },
  ];
}

export function header(ctx, { active = '' } = {}) {
  const { lang, settings, cartCount } = ctx;
  const other = lang === 'ar' ? 'en' : 'ar';
  const items = navItems(lang).map((i) =>
    `<a href="${i.href}" class="${active === i.key ? 'is-active' : ''}">${esc(i.label)}</a>`).join('');
  const mobileItems = navItems(lang).map((i) => `<a href="${i.href}">${esc(i.label)}</a>`).join('')
    + `<a href="/track">${esc(t(lang, 'nav.track'))}</a><a href="/contact">${esc(t(lang, 'nav.contact'))}</a>`;

  return `
  ${settings.demoBanner ? `<div class="demo-bar" id="demobar"><span>${lang === 'ar'
    ? 'نسخة تجريبية — المنتجات والأسعار والمقاسات بيانات مؤقتة'
    : 'Demo build — products, prices and sizes are placeholder data'}</span><button type="button" data-dismiss-demo aria-label="${esc(t(lang, 'common.close'))}">${icon.close}</button></div>` : ''}
  <div class="topbar"><div class="wrap"><span>${esc(settings.announcement?.[lang] || '')}</span></div></div>
  <header class="site-header">
    <div class="wrap header-inner">
      <button class="burger" type="button" data-nav-open aria-label="${esc(t(lang, 'nav.menu'))}" aria-controls="mobile-nav" aria-expanded="false">${icon.menu}</button>
      <a class="logo" href="/" aria-label="NOXXO">NOXXO</a>
      <nav class="main-nav" aria-label="${esc(t(lang, 'nav.shop'))}">${items}</nav>
      <div class="header-actions">
        <a class="lang-switch" href="/lang/${other}?next=${encodeURIComponent(ctx.path || '/')}" hreflang="${other}" aria-label="${esc(t(lang, 'header.langTo'))}">${esc(t(lang, 'header.langTo'))}</a>
        <a class="cart-link" href="/cart" aria-label="${esc(t(lang, 'nav.cart'))}">${icon.cart}<span class="cart-count" data-cart-count ${cartCount ? '' : 'hidden'}>${cartCount || 0}</span></a>
      </div>
    </div>
  </header>
  <div class="mobile-nav" id="mobile-nav" hidden>
    <div class="mobile-nav-head"><span class="logo">NOXXO</span><button type="button" data-nav-close aria-label="${esc(t(lang, 'nav.close'))}">${icon.close}</button></div>
    <nav>${mobileItems}</nav>
    <div class="mobile-nav-foot">
      <a class="btn btn-primary" href="/shop">${esc(t(lang, 'home.cta'))}</a>
      <a class="lang-switch" href="/lang/${other}?next=${encodeURIComponent(ctx.path || '/')}">${esc(t(lang, 'header.langTo'))}</a>
    </div>
  </div>`;
}

export function footer(ctx) {
  const { lang, settings } = ctx;
  const year = new Date().getFullYear();
  const ig = settings.instagram || '';
  const wa = settings.whatsapp || '';
  const cats = (ctx.db.categories || []).map((c) =>
    `<a href="/shop?category=${c.slug}">${esc(c.name[lang] || c.name.en)}</a>`).join('');
  return `
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div class="footer-brand">
        <a class="logo" href="/">NOXXO</a>
        <p>${esc(t(lang, 'footer.tagline'))}</p>
        <div class="socials">
          ${ig ? `<a href="https://instagram.com/${esc(ig)}" target="_blank" rel="noopener" aria-label="Instagram">${icon.instagram}</a>` : ''}
          ${wa ? `<a href="https://wa.me/${esc(wa.replace(/[^\d]/g, ''))}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon.whatsapp}</a>` : ''}
          ${settings.email ? `<a href="mailto:${esc(settings.email)}" aria-label="Email">${icon.mail}</a>` : ''}
        </div>
      </div>
      <div class="footer-col">
        <h4>${esc(t(lang, 'footer.shop'))}</h4>
        <a href="/shop?sort=new">${esc(t(lang, 'nav.new'))}</a>
        ${cats}
      </div>
      <div class="footer-col">
        <h4>${esc(t(lang, 'footer.help'))}</h4>
        <a href="/size-guide">${esc(t(lang, 'nav.sizeGuide'))}</a>
        <a href="/shipping">${esc(t(lang, 'page.shipping.title'))}</a>
        <a href="/returns">${esc(t(lang, 'page.returns.title'))}</a>
        <a href="/track">${esc(t(lang, 'nav.track'))}</a>
        <a href="/faq">${esc(t(lang, 'nav.faq'))}</a>
        <a href="/contact">${esc(t(lang, 'nav.contact'))}</a>
      </div>
      <div class="footer-col">
        <h4>${esc(t(lang, 'footer.legal'))}</h4>
        <a href="/privacy">${esc(t(lang, 'page.privacy.title'))}</a>
        <a href="/terms">${esc(t(lang, 'page.terms.title'))}</a>
        <a href="/returns">${esc(t(lang, 'page.returns.title'))}</a>
      </div>
    </div>
    <div class="wrap footer-bottom">
      <span>${esc(t(lang, 'footer.rights', { year }))}</span>
      <span class="footer-pay">
        <span class="pay-chip">${esc(t(lang, 'footer.cod'))}</span>
        <span class="pay-chip is-muted">${esc(t(lang, 'footer.payments'))}</span>
      </span>
      <span>${esc(t(lang, 'footer.madeIn'))}</span>
    </div>
  </footer>`;
}

export function layout(ctx, opts) {
  const { lang } = ctx;
  const {
    title, description = '', body = '', extraHead = '', active = '', bodyClass = '', canonical = '',
    ogImage = '', ld = null, noindex = false,
  } = opts;
  const site = ctx.settings.storeName || 'NOXXO';
  const fullTitle = title ? `${title} — ${site}` : `${site} — ${t(lang, 'home.titleAr')}`;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const canon = canonical || `${ctx.origin || ''}${ctx.path || '/'}`;
  const ogImg = ogImage ? `${ctx.origin || ''}${ogImage}` : `${ctx.origin || ''}/img/og.png`;
  const pixel = String(ctx.settings.metaPixelId || '').replace(/\D/g, '');
  const ldBlocks = (Array.isArray(ld) ? ld : ld ? [ld] : [])
    .map((b) => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, '\\u003c')}</script>`).join('\n');
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff">
${noindex ? '<meta name="robots" content="noindex, nofollow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<link rel="canonical" href="${esc(canon)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canon)}">
<meta property="og:image" content="${esc(ogImg)}">
<meta property="og:image:alt" content="${esc(fullTitle)}">
<meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_US'}">
<meta property="og:locale:alternate" content="${lang === 'ar' ? 'en_US' : 'ar_EG'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/cairo-900-normal-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/fonts.css">
<link rel="stylesheet" href="/css/style.css">
${ldBlocks}
${extraHead}
${pixel ? `<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${pixel}');fbq('track','PageView');
</script>` : ''}
</head>
<body class="${bodyClass}">
<a class="skip-link" href="#main">${esc(t(lang, 'header.skip'))}</a>
${header(ctx, { active })}
<main id="main">${body}</main>
${footer(ctx)}
${whatsappFab(ctx)}
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="/js/main.js" defer></script>
</body>
</html>`;
}

// ---------- shared components ----------

// Floating WhatsApp support button. Rendered only when a number is configured in settings.
export function whatsappFab(ctx, text = '') {
  const { lang, settings } = ctx;
  const num = String(settings.whatsapp || '').replace(/\D/g, '');
  if (!num) return '';
  const msg = text || (lang === 'ar' ? 'أهلاً NOXXO، عندي سؤال' : 'Hi NOXXO, I have a question');
  return `<a class="wa-fab" href="https://wa.me/${num}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" aria-label="WhatsApp">${icon.whatsapp}<span>${esc(t(lang, 'cart.trustSupport'))}</span></a>`;
}

export function whatsappLink(ctx, text) {
  const num = String(ctx.settings.whatsapp || '').replace(/\D/g, '');
  if (!num) return '';
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

// Trust strip: only claims the store actually honours today (COD is live, exchange window is in the policy).
export function trustRow(lang) {
  return `<ul class="trust-row">
    <li>${icon.check}<span>${esc(t(lang, 'cart.trustCod'))}</span></li>
    <li>${icon.refresh}<span>${esc(t(lang, 'cart.trustReturn'))}</span></li>
    <li>${icon.truck}<span>${esc(t(lang, 'cart.trustShip'))}</span></li>
  </ul>`;
}

export function priceBlock(p, lang, { large = false } = {}) {
  const hasCompare = Number(p.compareAt) > Number(p.price);
  return `<div class="price ${large ? 'price-lg' : ''}">
    <span class="price-now">${esc(money(p.price, lang))}</span>
    ${hasCompare ? `<span class="price-was">${esc(money(p.compareAt, lang))}</span>` : ''}
  </div>`;
}

export function stockState(p) {
  const total = (p.sizes || []).reduce((n, s) => n + (Number(s.stock) || 0), 0);
  if (total <= 0) return { total, state: 'out' };
  if (total <= 4) return { total, state: 'low' };
  return { total, state: 'in' };
}

export function productCard(p, lang, { eager = false } = {}) {
  const img = p.images?.[0] || '/img/hero.png';
  const img2 = p.images?.[1] || img;
  const st = stockState(p);
  const badge = p.badge === 'new' ? t(lang, 'common.new') : p.badge === 'best' ? t(lang, 'common.bestSeller') : '';
  const colors = (p.colors || []).slice(0, 4).map((c) =>
    `<span class="dot" style="background:${esc(c.hex)}" title="${esc(c[lang] || c.en)}"></span>`).join('');
  return `<article class="pcard ${st.state === 'out' ? 'is-out' : ''}">
    <a class="pcard-media" href="/product/${esc(p.slug)}" aria-label="${esc(p.name[lang] || p.name.en)}">
      <img src="${esc(img)}" alt="${esc(p.name[lang] || p.name.en)}" loading="${eager ? 'eager' : 'lazy'}" width="1200" height="1600">
      <img class="pcard-alt" src="${esc(img2)}" alt="" aria-hidden="true" loading="lazy" width="1200" height="1600">
      ${badge ? `<span class="badge">${esc(badge)}</span>` : ''}
      ${st.state === 'out' ? `<span class="badge badge-out">${esc(t(lang, 'common.outOfStock'))}</span>` : ''}
      <span class="pcard-quick">${esc(t(lang, 'common.viewAll'))}</span>
    </a>
    <div class="pcard-body">
      <h3><a href="/product/${esc(p.slug)}">${esc(p.name[lang] || p.name.en)}</a></h3>
      <div class="pcard-meta">
        ${priceBlock(p, lang)}
        <span class="dots">${colors}</span>
      </div>
    </div>
  </article>`;
}

export function sectionHead(lang, title, sub, { href = '', linkLabel = '' } = {}) {
  return `<div class="section-head">
    <div>
      <h2 class="section-title">${esc(title)}</h2>
      ${sub ? `<p class="section-sub">${esc(sub)}</p>` : ''}
    </div>
    ${href ? `<a class="text-link" href="${href}">${esc(linkLabel || t(lang, 'common.viewAll'))} ${icon.arrow}</a>` : ''}
  </div>`;
}

export function breadcrumbs(lang, items) {
  const parts = items.map((it, i) => (i === items.length - 1
    ? `<span aria-current="page">${esc(it.label)}</span>`
    : `<a href="${esc(it.href)}">${esc(it.label)}</a><span class="crumb-sep">/</span>`));
  return `<nav class="crumbs" aria-label="breadcrumb">${parts.join('')}</nav>`;
}
