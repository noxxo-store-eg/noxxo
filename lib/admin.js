// Admin dashboard views.
import { esc, money, fmtDateTime, fmtDate } from './util.js';
import { t } from './i18n.js';
import { icon } from './layout.js';
import { onlineStatus, PROVIDERS } from './payments.js';
import { list as shipList } from './shipping.js';
import { config as notifyConfig } from './notifications.js';

export const STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'];

export function adminLayout(ctx, { title, body, active = '', actions = '', csrf = '' }) {
  const { lang } = ctx;
  const nav = [
    ['dashboard', '/admin', 'a.dashboard'],
    ['orders', '/admin/orders', 'a.orders'],
    ['reports', '/admin/reports', 'a.reports'],
    ['products', '/admin/products', 'a.products'],
    ['shipping', '/admin/shipping', 'a.shipping'],
    ['discounts', '/admin/discounts', 'a.discounts'],
    ['subscribers', '/admin/subscribers', 'a.subscribers'],
    ['settings', '/admin/settings', 'a.settings'],
  ].map(([key, href, label]) => `<a href="${href}" class="${active === key ? 'is-on' : ''}">${esc(t(lang, label))}</a>`).join('');
  const other = lang === 'ar' ? 'en' : 'ar';
  return `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} — NOXXO</title>
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/fonts.css">
<link rel="stylesheet" href="/css/style.css">
</head>
<body class="admin">
<div class="admin-shell">
  <aside class="admin-side">
    <div class="side-brand"><span class="logo">NOXXO</span><em>${esc(lang === 'ar' ? 'لوحة التحكم' : 'Dashboard')}</em></div>
    <nav>${nav}</nav>
    <div class="side-foot">
      <a href="/" target="_blank">${esc(t(lang, 'a.viewStore'))} ${icon.arrow}</a>
      <a href="/lang/${other}?next=${encodeURIComponent(ctx.path || '/admin')}">${esc(t(lang, 'a.lang'))}: ${esc(other === 'ar' ? 'العربية' : 'English')}</a>
      <form method="post" action="/admin/logout"><input type="hidden" name="csrf" value="${esc(csrf)}"><button class="link-btn" type="submit">${esc(t(lang, 'a.logout'))}</button></form>
    </div>
  </aside>
  <div class="admin-main">
    <header class="admin-top">
      <h1>${esc(title)}</h1>
      <div class="admin-actions">${actions}</div>
    </header>
    <div class="admin-body">${body}</div>
  </div>
</div>
<script src="/js/admin.js" defer></script>
</body>
</html>`;
}

export function loginPage(ctx, { error = '' } = {}) {
  const { lang } = ctx;
  return `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(t(lang, 'a.login'))} — NOXXO</title>
<link rel="stylesheet" href="/css/fonts.css"><link rel="stylesheet" href="/css/style.css"></head>
<body class="admin admin-login"><div class="login-card">
  <span class="logo">NOXXO</span>
  <h1>${esc(t(lang, 'a.login'))}</h1>
  <form method="post" action="/admin/login">
    <div class="field"><label for="pw">${esc(t(lang, 'a.password'))}</label>
      <input id="pw" type="password" name="password" required autofocus autocomplete="current-password"></div>
    <button class="btn btn-primary btn-block" type="submit">${esc(t(lang, 'a.enter'))}</button>
    ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
  </form>
  <a class="text-link small" href="/">${esc(t(lang, 'a.viewStore'))}</a>
</div></body></html>`;
}

export function setupPage(ctx, { error = '' } = {}) {
  const { lang } = ctx;
  return `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(t(lang, 'a.setupTitle'))} — NOXXO</title>
<link rel="stylesheet" href="/css/fonts.css"><link rel="stylesheet" href="/css/style.css"></head>
<body class="admin admin-login"><div class="login-card">
  <span class="logo">NOXXO</span>
  <h1>${esc(t(lang, 'a.setupTitle'))}</h1>
  <p class="muted">${esc(t(lang, 'a.setupSub'))}</p>
  <form method="post" action="/admin/setup">
    <div class="field"><label for="pw1">${esc(t(lang, 'a.password'))}</label>
      <input id="pw1" type="password" name="password" required minlength="8" autocomplete="new-password">
      <span class="field-hint">${esc(t(lang, 'a.passwordHint'))}</span></div>
    <div class="field"><label for="pw2">${esc(lang === 'ar' ? 'تأكيد كلمة السر' : 'Confirm password')}</label>
      <input id="pw2" type="password" name="password2" required minlength="8" autocomplete="new-password"></div>
    <button class="btn btn-primary btn-block" type="submit">${esc(t(lang, 'a.setupBtn'))}</button>
    ${error ? `<p class="form-error">${esc(error)}</p>` : ''}
  </form>
</div></body></html>`;
}

const badge = (lang, status) => `<span class="badge-status s-${esc(status)}">${esc(t(lang, `status.${status}`))}</span>`;

export function overview(ctx, data) {
  const { lang } = ctx;
  const { todayCount, totalRevenue, rev30, pendingCount, lowStock, recent } = data;
  const kpi = (label, value, cls = '') => `<div class="kpi ${cls}"><span>${esc(label)}</span><b>${value}</b></div>`;
  const body = `
    ${ctx.settings.demoBanner ? `<div class="admin-note">${esc(t(lang, 'a.demoNote'))}</div>` : ''}
    <div class="kpi-grid">
      ${kpi(t(lang, 'a.today'), todayCount)}
      ${kpi(t(lang, 'a.pending'), pendingCount, pendingCount ? 'is-warn' : '')}
      ${kpi(t(lang, 'a.revenue30'), esc(money(rev30, lang)))}
      ${kpi(t(lang, 'a.revenue'), esc(money(totalRevenue, lang)))}
      ${kpi(t(lang, 'a.lowStock'), lowStock, lowStock ? 'is-warn' : '')}
    </div>
    <section class="admin-card">
      <div class="admin-card-head"><h2>${esc(t(lang, 'a.recentOrders'))}</h2>
        <a class="text-link small" href="/admin/orders">${esc(t(lang, 'common.viewAll'))} ${icon.arrow}</a></div>
      ${recent.length ? ordersTable(lang, recent) : `<p class="muted pad">${esc(t(lang, 'a.noOrders'))}</p>`}
    </section>
    <div class="admin-cols">
      <section class="admin-card pad">
        <h2>${esc(t(lang, 'a.quickActions'))}</h2>
        <div class="quick-actions">
          <a class="btn btn-primary" href="/admin/products/new">${esc(t(lang, 'a.newProduct'))}</a>
          <a class="btn btn-ghost" href="/admin/shipping">${esc(t(lang, 'a.shipping'))}</a>
          <a class="btn btn-ghost" href="/admin/settings">${esc(t(lang, 'a.settings'))}</a>
        </div>
        <p class="muted small">${esc(t(lang, 'a.ordersNote'))}</p>
      </section>
      <section class="admin-card pad">
        <h2>${esc(t(lang, 'a.paymentTitle'))}</h2>
        ${paymentStatusBox(ctx)}
      </section>
    </div>`;
  return adminLayout(ctx, { title: t(lang, 'a.dashboard'), body, active: 'dashboard', csrf: ctx.csrf });
}

export function ordersTable(lang, orders) {
  return `<div class="table-wrap"><table class="admin-table">
    <thead><tr><th>${esc(t(lang, 'order.number'))}</th><th>${esc(t(lang, 'a.date'))}</th>
      <th>${esc(t(lang, 'a.customer'))}</th><th>${esc(t(lang, 'a.address'))}</th><th>${esc(t(lang, 'a.shippingFee'))}</th><th>${esc(t(lang, 'a.total'))}</th>
      <th>${esc(t(lang, 'a.status'))}</th><th></th></tr></thead>
    <tbody>${orders.map((o) => `<tr>
      <td><b>${esc(o.number)}</b></td>
      <td>${esc(fmtDateTime(o.createdAt, lang))}</td>
      <td>${esc(o.customer.name)}<br><span class="muted small" dir="ltr">${esc(o.customer.phone)}</span></td>
      <td><span class="muted small">${esc(o.customer.gov)} · ${esc(o.customer.city)}<br>${esc(o.customer.address)}</span></td>
      <td>${esc(o.shipping === 0 ? t(lang, 'common.free') : money(o.shipping, lang))}</td>
      <td>${esc(money(o.total, lang))}<br><span class="muted small">${esc(t(lang, o.payment.method === 'cod' ? 'payment.cod' : 'payment.online'))}</span></td>
      <td>${badge(lang, o.status)}</td>
      <td><a class="btn btn-sm" href="/admin/orders/${esc(o.id)}">${esc(t(lang, 'a.view'))}</a></td>
    </tr>`).join('')}</tbody></table></div>`;
}

export function ordersPage(ctx, { orders, filter, q }) {
  const { lang } = ctx;
  const chips = [['', 'a.all'], ...STATUSES.map((s) => [s, `status.${s}`])].map(([v, k]) =>
    `<a class="chip ${filter === v ? 'is-on' : ''}" href="/admin/orders${v ? `?status=${v}` : ''}">${esc(t(lang, k))}</a>`).join('');
  const body = `
    <form class="admin-toolbar" method="get" action="/admin/orders">
      <input type="search" name="q" value="${esc(q || '')}" placeholder="${esc(t(lang, 'a.searchOrders'))}">
      ${filter ? `<input type="hidden" name="status" value="${esc(filter)}">` : ''}
      <button class="btn btn-sm" type="submit">${esc(t(lang, 'header.search'))}</button>
    </form>
    <div class="chips row">${chips}</div>
    <section class="admin-card">
      ${orders.length ? ordersTable(lang, orders) : `<p class="muted pad">${esc(t(lang, 'a.noOrders'))}</p>`}
    </section>`;
  return adminLayout(ctx, { title: t(lang, 'a.orders'), body, active: 'orders', csrf: ctx.csrf });
}

export function orderDetail(ctx, order) {
  const { lang } = ctx;
  const body = `
    <div class="admin-cols">
      <section class="admin-card pad">
        <h2>${esc(t(lang, 'a.orderDetail'))} · ${esc(order.number)}</h2>
        <div class="table-wrap"><table class="admin-table">
          <thead><tr><th>${esc(t(lang, 'a.productName'))}</th><th>${esc(t(lang, 'a.colorsCol'))}</th><th>${esc(t(lang, 'a.size'))}</th><th>${esc(t(lang, 'a.qty'))}</th>
            <th>${esc(t(lang, 'a.priceEach'))}</th><th>${esc(t(lang, 'common.total'))}</th></tr></thead>
          <tbody>${order.items.map((it) => `<tr>
            <td>${esc(it.name[lang] || it.name.en)}<br><span class="muted small">${esc(it.code)}</span></td>
            <td>${it.colorName ? `<span class="dot inline" style="background:${esc(it.color || it.colorName.hex || '')}"></span> ${esc(it.colorName[lang] || it.colorName.en)}` : '—'}</td>
            <td>${esc(it.size)}</td><td>${it.qty}</td>
            <td>${esc(money(it.price, lang))}</td><td>${esc(money(it.price * it.qty, lang))}</td></tr>`).join('')}
          </tbody></table></div>
        <dl class="admin-totals">
          <div><dt>${esc(t(lang, 'common.subtotal'))}</dt><dd>${esc(money(order.subtotal, lang))}</dd></div>
          <div><dt>${esc(t(lang, 'common.shipping'))}</dt><dd>${esc(money(order.shipping, lang))}</dd></div>
          ${order.discount && order.discount.amount ? `<div><dt>${esc(t(lang, 'common.discount'))} (${esc(order.discount.code)})</dt><dd>−${esc(money(order.discount.amount, lang))}</dd></div>` : ''}
          <div class="sum-total"><dt>${esc(t(lang, 'common.total'))}</dt><dd>${esc(money(order.total, lang))}</dd></div>
        </dl>
        <h3>${esc(t(lang, 'a.timeline'))}</h3>
        <ul class="admin-timeline">
          ${(order.timeline || []).map((e) => `<li><b>${esc(t(lang, `status.${e.status}`))}</b>
            <span class="muted small">${esc(fmtDateTime(e.at, lang))}</span>
            ${e.note ? `<em>${esc(e.note)}</em>` : ''}</li>`).join('')}
        </ul>
      </section>

      <div class="admin-side-col">
        <section class="admin-card pad">
          <h2>${esc(t(lang, 'a.customerInfo'))}</h2>
          <p><b>${esc(order.customer.name)}</b><br>
          <a href="tel:${esc(order.customer.phone)}" dir="ltr">${esc(order.customer.phone)}</a><br>
          ${esc(order.customer.address)}<br>${esc(order.customer.city)}، ${esc(order.customer.gov)}</p>
          ${order.customer.notes ? `<p class="muted small">${esc(order.customer.notes)}</p>` : ''}
          <p class="muted small">${esc(t(lang, 'a.paymentMethod'))}: ${esc(t(lang, order.payment.method === 'cod' ? 'payment.cod' : 'payment.online'))}
            · ${esc(t(lang, order.payment.status === 'paid' ? 'payment.paid' : 'payment.unpaid'))}</p>
          ${order.attribution ? `<p class="muted small">${esc(t(lang, 'a.attribution'))}: ${esc([order.attribution.utm_source, order.attribution.utm_medium, order.attribution.utm_campaign].filter(Boolean).join(' / ') || '—')}</p>` : ''}
          ${order.bundle && order.bundle.amount ? `<p class="muted small">${esc(t(lang, 'cart.bundleLine', { qty: order.bundle.qty, percent: order.bundle.percent }))} · −${esc(money(order.bundle.amount, lang))}</p>` : ''}
          <a class="btn btn-ghost btn-block" target="_blank" rel="noopener" href="${esc(waConfirmUrl(ctx, order))}">${icon.whatsapp} ${esc(t(lang, 'a.waConfirm'))}</a>
          <p class="muted small">${esc(t(lang, 'a.waConfirmNote'))}</p>
        </section>

        <section class="admin-card pad">
          <h2>${esc(t(lang, 'a.updateStatus'))}</h2>
          <form method="post" action="/admin/orders/${esc(order.id)}/status" class="stack">
            <input type="hidden" name="csrf" value="${esc(ctx.csrf)}">
            <select name="status">
              ${STATUSES.map((s) => `<option value="${s}" ${order.status === s ? 'selected' : ''}>${esc(t(lang, `status.${s}`))}</option>`).join('')}
            </select>
            <input type="text" name="note" placeholder="${esc(t(lang, 'a.note'))}">
            <button class="btn btn-primary" type="submit">${esc(t(lang, 'a.save'))}</button>
          </form>
          <p class="muted small">${esc(t(lang, 'a.restockNote'))}</p>
        </section>

        <a class="btn btn-ghost btn-block" href="/admin/orders/${esc(order.id)}/print" target="_blank">${esc(t(lang, 'a.print'))}</a>
        <a class="btn btn-ghost btn-block" href="/admin/orders">${esc(t(lang, 'a.back'))}</a>
      </div>
    </div>`;
  return adminLayout(ctx, { title: `${t(lang, 'a.orderDetail')} · ${order.number}`, body, active: 'orders', csrf: ctx.csrf });
}

export function productsPage(ctx, { products }) {
  const { lang } = ctx;
  const body = `
    <div class="admin-toolbar"><a class="btn btn-primary" href="/admin/products/new">${esc(t(lang, 'a.newProduct'))}</a></div>
    <section class="admin-card">
      <div class="table-wrap"><table class="admin-table">
        <thead><tr><th></th><th>${esc(t(lang, 'a.productName'))}</th><th>${esc(t(lang, 'a.code'))}</th>
          <th>${esc(t(lang, 'a.category'))}</th><th>${esc(t(lang, 'a.price'))}</th><th>${esc(t(lang, 'a.stock'))}</th>
          <th>${esc(t(lang, 'a.active'))}</th><th></th></tr></thead>
        <tbody>${products.map((p) => {
          const stock = (p.sizes || []).reduce((n, s) => n + (Number(s.stock) || 0), 0);
          return `<tr>
            <td><img class="thumb-sm" src="${esc(p.images?.[0] || '')}" alt=""></td>
            <td><b>${esc(p.name[lang] || p.name.en)}</b><br><span class="muted small">${esc(p.name.en)}</span></td>
            <td>${esc(p.code)}</td>
            <td>${esc((ctx.db.categories.find((c) => c.slug === p.category)?.name[lang]) || p.category)}</td>
            <td>${esc(money(p.price, lang))}</td>
            <td>${stock}${stock <= 4 ? ' ⚠' : ''}</td>
            <td>${p.active ? '✓' : '—'}</td>
            <td><a class="btn btn-sm" href="/admin/products/${esc(p.id)}">${esc(t(lang, 'a.edit'))}</a></td>
          </tr>`;
        }).join('')}</tbody></table></div>
      ${products.length ? '' : `<p class="muted pad">${esc(t(lang, 'a.noProducts'))}</p>`}
    </section>`;
  return adminLayout(ctx, { title: t(lang, 'a.products'), body, active: 'products', csrf: ctx.csrf });
}

export function productForm(ctx, p, { isNew = false } = {}) {
  const { lang, db } = ctx;
  const sizes = p.sizes || [{ size: '', stock: 0 }];
  const colors = p.colors || [];
  const images = p.images || [];
  const body = `
    <form method="post" action="/admin/products/save" class="admin-form" data-product-form>
      <input type="hidden" name="csrf" value="${esc(ctx.csrf)}">
      <input type="hidden" name="id" value="${esc(p.id || '')}">

      <div class="admin-cols">
        <section class="admin-card pad">
          <h2>${esc(lang === 'ar' ? 'البيانات' : 'Details')}</h2>
          <div class="field"><label>${esc(t(lang, 'a.nameAr'))}</label><input name="name_ar" required value="${esc(p.name?.ar || '')}"></div>
          <div class="field"><label>${esc(t(lang, 'a.nameEn'))}</label><input name="name_en" required value="${esc(p.name?.en || '')}"></div>
          <div class="field"><label>${esc(t(lang, 'a.descAr'))}</label><textarea name="desc_ar" rows="4">${esc(p.desc?.ar || '')}</textarea></div>
          <div class="field"><label>${esc(t(lang, 'a.descEn'))}</label><textarea name="desc_en" rows="4">${esc(p.desc?.en || '')}</textarea></div>
          <div class="field-row">
            <div class="field"><label>${esc(t(lang, 'a.code'))}</label><input name="code" value="${esc(p.code || '')}" placeholder="HOOD-003"></div>
            <div class="field"><label>${esc(t(lang, 'a.category'))}</label>
              <select name="category">${db.categories.map((c) => `<option value="${esc(c.slug)}" ${p.category === c.slug ? 'selected' : ''}>${esc(c.name[lang])}</option>`).join('')}</select></div>
          </div>
          <div class="field-row">
            <div class="field"><label>${esc(t(lang, 'a.price'))}</label><input name="price" type="number" min="0" step="1" required value="${esc(p.price ?? 0)}"></div>
            <div class="field"><label>${esc(t(lang, 'a.compareAt'))}</label><input name="compareAt" type="number" min="0" step="1" value="${esc(p.compareAt || 0)}"></div>
          </div>
          <div class="field-row">
            <div class="field"><label>${esc(t(lang, 'a.badge'))}</label>
              <select name="badge">
                <option value="" ${!p.badge ? 'selected' : ''}>${esc(t(lang, 'a.badgeNone'))}</option>
                <option value="new" ${p.badge === 'new' ? 'selected' : ''}>${esc(t(lang, 'a.badgeNew'))}</option>
                <option value="best" ${p.badge === 'best' ? 'selected' : ''}>${esc(t(lang, 'a.badgeBest'))}</option>
              </select></div>
            <div class="field check"><label><input type="checkbox" name="active" value="1" ${p.active !== false ? 'checked' : ''}> ${esc(t(lang, 'a.active'))}</label></div>
          </div>
        </section>

        <div class="admin-side-col">
          <section class="admin-card pad">
            <h2>${esc(t(lang, 'a.images'))}</h2>
            <div class="img-list" data-images>
              ${images.map((src, i) => `<div class="img-row"><img src="${esc(src)}" alt=""><input type="hidden" name="image" value="${esc(src)}">
                <span class="img-move"><button type="button" data-move-image="up" aria-label="up" ${i === 0 ? 'disabled' : ''}>↑</button><button type="button" data-move-image="down" aria-label="down" ${i === images.length - 1 ? 'disabled' : ''}>↓</button></span>
                <button type="button" class="link-btn" data-remove-image>${esc(t(lang, 'a.remove'))}</button></div>`).join('')}
            </div>
            <label class="btn btn-ghost btn-sm upload-btn">${esc(t(lang, 'a.upload'))}
              <input type="file" accept="image/*" data-upload hidden multiple>
            </label>
            <p class="muted small">${esc(lang === 'ar' ? 'أول صورة هي الصورة الرئيسية. المقاس المناسب 1200×1600.' : 'The first image is the main one. 1200×1600 works best.')}</p>
          </section>

          <section class="admin-card pad">
            <h2>${esc(t(lang, 'a.sizes'))}</h2>
            <div data-sizes>
              ${sizes.map((s) => `<div class="size-row">
                <input name="size" placeholder="M" value="${esc(s.size)}">
                <input name="stock" type="number" min="0" step="1" placeholder="0" value="${esc(s.stock ?? 0)}">
                <button type="button" class="link-btn" data-remove-row>${esc(t(lang, 'a.remove'))}</button>
              </div>`).join('')}
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-add-size>+ ${esc(t(lang, 'a.addSize'))}</button>
          </section>

          <section class="admin-card pad">
            <h2>${esc(t(lang, 'a.colors'))}</h2>
            <div data-colors>
              ${colors.map((c) => `<div class="color-row">
                <input name="color_ar" placeholder="أسود" value="${esc(c.ar || '')}">
                <input name="color_en" placeholder="Black" value="${esc(c.en || '')}">
                <input name="color_hex" type="color" value="${esc(c.hex || '#111111')}">
                <button type="button" class="link-btn" data-remove-row>${esc(t(lang, 'a.remove'))}</button>
              </div>`).join('')}
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-add-color>+ ${esc(t(lang, 'a.addColor'))}</button>
          </section>
        </div>
      </div>

      <div class="admin-form-foot">
        <button class="btn btn-primary btn-lg" type="submit">${esc(t(lang, 'a.save'))}</button>
        <a class="btn btn-ghost" href="/admin/products">${esc(t(lang, 'a.back'))}</a>
        ${!isNew ? `<button class="btn btn-danger" type="submit" name="delete" value="1" onclick="return confirm('${esc(t(lang, 'a.confirmDelete'))}')">${esc(t(lang, 'a.delete'))}</button>` : ''}
      </div>
      ${!isNew ? `<p class="muted small">${esc(t(lang, 'a.deleteProductWarn'))}</p>` : ''}
    </form>`;
  return adminLayout(ctx, {
    title: isNew ? t(lang, 'a.newProduct') : `${t(lang, 'a.editProduct')} · ${p.code || ''}`,
    body, active: 'products', csrf: ctx.csrf,
  });
}

export function shippingAdmin(ctx) {
  const { lang, db } = ctx;
  const zones = shipList(db);
  const body = `
    <div class="admin-note">${esc(t(lang, 'a.shippingNote'))}</div>
    <form method="post" action="/admin/shipping" class="admin-card">
      <input type="hidden" name="csrf" value="${esc(ctx.csrf)}">
      <div class="table-wrap"><table class="admin-table">
        <thead><tr><th>${esc(t(lang, 'a.gov'))}</th><th>${esc(t(lang, 'a.fee'))}</th><th>${esc(t(lang, 'a.days'))}</th><th>${esc(t(lang, 'a.active'))}</th></tr></thead>
        <tbody>${zones.map((z, i) => `<tr>
          <td>${esc(z.gov[lang])}<br><span class="muted small">${esc(z.gov.en)}</span><input type="hidden" name="gov" value="${esc(z.key)}"></td>
          <td><input class="num" type="number" min="0" step="1" name="fee" value="${z.fee}"></td>
          <td><input class="num" type="number" min="0" step="1" name="days" value="${z.days}"></td>
          <td><input type="checkbox" name="active" value="${esc(z.key)}" ${z.active ? 'checked' : ''}></td>
        </tr>`).join('')}</tbody></table></div>
      <div class="admin-form-foot">
        <button class="btn btn-primary" type="submit">${esc(t(lang, 'a.save'))}</button>
      </div>
    </form>
    <form method="post" action="/admin/settings" class="admin-card pad">
      <input type="hidden" name="csrf" value="${esc(ctx.csrf)}">
      <input type="hidden" name="partial" value="shipping">
      <h2>${esc(t(lang, 'a.freeThreshold'))}</h2>
      <div class="field-row">
        <div class="field"><input type="number" min="0" step="1" name="freeShippingThreshold" value="${esc(ctx.settings.freeShippingThreshold || 0)}"></div>
        <div class="field"><button class="btn btn-primary" type="submit">${esc(t(lang, 'a.save'))}</button></div>
      </div>
    </form>`;
  return adminLayout(ctx, { title: t(lang, 'a.shipping'), body, active: 'shipping', csrf: ctx.csrf });
}

export function discountsAdmin(ctx) {
  const { lang, db } = ctx;
  const list = db.discounts || [];
  const body = `
    <section class="admin-card">
      ${list.length ? `<div class="table-wrap"><table class="admin-table">
        <thead><tr><th>${esc(t(lang, 'a.code'))}</th><th>${esc(t(lang, 'a.type'))}</th><th>${esc(t(lang, 'a.value'))}</th>
          <th>${esc(t(lang, 'a.minSubtotal'))}</th><th>${esc(t(lang, 'a.usage'))}</th><th>${esc(t(lang, 'a.active'))}</th><th></th></tr></thead>
        <tbody>${list.map((d) => `<tr>
          <td><b>${esc(d.code)}</b></td>
          <td>${esc(t(lang, d.type === 'percent' ? 'a.percent' : 'a.fixed'))}</td>
          <td>${d.type === 'percent' ? d.value + '%' : esc(money(d.value, lang))}</td>
          <td>${esc(money(d.minSubtotal || 0, lang))}</td>
          <td>${d.used || 0}${d.usageLimit ? ' / ' + d.usageLimit : ''}</td>
          <td>${d.active ? '✓' : '—'}</td>
          <td><form method="post" action="/admin/discounts/delete"><input type="hidden" name="csrf" value="${esc(ctx.csrf)}"><input type="hidden" name="code" value="${esc(d.code)}"><button class="link-btn" type="submit">${esc(t(lang, 'a.delete'))}</button></form></td>
        </tr>`).join('')}</tbody></table></div>` : `<p class="muted pad">${esc(lang === 'ar' ? 'مفيش كودات خصم.' : 'No discount codes.')}</p>`}
    </section>
    <section class="admin-card pad">
      <h2>${esc(t(lang, 'a.addDiscount'))}</h2>
      <form method="post" action="/admin/discounts/add" class="field-row">
        <input type="hidden" name="csrf" value="${esc(ctx.csrf)}">
        <div class="field"><label>${esc(t(lang, 'a.code'))}</label><input name="code" required placeholder="WELCOME10"></div>
        <div class="field"><label>${esc(t(lang, 'a.type'))}</label><select name="type"><option value="percent">${esc(t(lang, 'a.percent'))}</option><option value="fixed">${esc(t(lang, 'a.fixed'))}</option></select></div>
        <div class="field"><label>${esc(t(lang, 'a.value'))}</label><input name="value" type="number" min="1" required></div>
        <div class="field"><label>${esc(t(lang, 'a.minSubtotal'))}</label><input name="minSubtotal" type="number" min="0" value="0"></div>
        <div class="field"><button class="btn btn-primary" type="submit">${esc(t(lang, 'a.addDiscount'))}</button></div>
      </form>
    </section>`;
  return adminLayout(ctx, { title: t(lang, 'a.discounts'), body, active: 'discounts', csrf: ctx.csrf });
}

export function subscribersAdmin(ctx) {
  const { lang, db } = ctx;
  const subs = db.subscribers || [];
  const body = `<section class="admin-card">
    <div class="admin-card-head"><h2>${esc(t(lang, 'a.subscribersTitle'))} (${subs.length})</h2>
      <a class="btn btn-sm" href="/admin/subscribers.csv">${esc(t(lang, 'a.exportCsv'))}</a></div>
    ${subs.length ? `<div class="table-wrap"><table class="admin-table">
      <thead><tr><th>${esc(lang === 'ar' ? 'الإيميل' : 'Email')}</th><th>${esc(t(lang, 'a.date'))}</th><th>${esc(t(lang, 'a.lang'))}</th></tr></thead>
      <tbody>${subs.map((s) => `<tr><td dir="ltr">${esc(s.email)}</td><td>${esc(fmtDateTime(s.at, lang))}</td><td>${esc(s.lang || 'ar')}</td></tr>`).join('')}</tbody></table></div>`
      : `<p class="muted pad">${esc(t(lang, 'a.noSubscribers'))}</p>`}
  </section>`;
  return adminLayout(ctx, { title: t(lang, 'a.subscribers'), body, active: 'subscribers', csrf: ctx.csrf });
}

export function paymentStatusBox(ctx) {
  const { lang } = ctx;
  const s = onlineStatus(ctx.settings);
  return `<p class="pay-status ${s.live ? 'is-ok' : 'is-off'}">
    <b>${esc(s.providerName)}</b> — ${esc(s.live ? t(lang, 'a.connected') : t(lang, 'a.notConnected'))}</p>
  <p class="muted small">${esc(t(lang, 'a.paymentNote'))}</p>`;
}

export function settingsAdmin(ctx) {
  const { lang } = ctx;
  const s = ctx.settings;
  const p = s.payment || {};
  const n = s.notifications || {};
  const nc = notifyConfig(s);
  const body = `
    <form method="post" action="/admin/settings" class="admin-form">
      <input type="hidden" name="csrf" value="${esc(ctx.csrf)}">
      <div class="admin-cols">
        <section class="admin-card pad">
          <h2>${esc(lang === 'ar' ? 'المتجر' : 'Store')}</h2>
          <div class="field"><label>${esc(t(lang, 'a.storeName'))}</label><input name="storeName" value="${esc(s.storeName)}"></div>
          <div class="field"><label>${esc(t(lang, 'a.announcementAr'))}</label><input name="announcement_ar" value="${esc(s.announcement?.ar || '')}"></div>
          <div class="field"><label>${esc(t(lang, 'a.announcementEn'))}</label><input name="announcement_en" value="${esc(s.announcement?.en || '')}"></div>
          <div class="field"><label>${esc(t(lang, 'a.whatsapp'))}</label><input name="whatsapp" dir="ltr" value="${esc(s.whatsapp || '')}" placeholder="201012345678"></div>
          <div class="field"><label>${esc(t(lang, 'a.email'))}</label><input name="email" dir="ltr" value="${esc(s.email || '')}" placeholder="hello@noxxo.com"></div>
          <div class="field"><label>${esc(t(lang, 'a.instagram'))}</label><input name="instagram" dir="ltr" value="${esc(s.instagram || '')}" placeholder="noxxo"></div>
          <div class="field check"><label><input type="checkbox" name="demoBanner" value="1" ${s.demoBanner ? 'checked' : ''}> ${esc(t(lang, 'a.demoBanner'))}</label></div>
        </section>

        <div class="admin-side-col">
          <section class="admin-card pad">
            <h2>${esc(t(lang, 'checkout.payment'))}</h2>
            <div class="field check"><label><input type="checkbox" name="codEnabled" value="1" ${s.codEnabled !== false ? 'checked' : ''}> ${esc(t(lang, 'a.codEnabled'))}</label></div>
            <div class="field check"><label><input type="checkbox" name="onlinePaymentsEnabled" value="1" ${s.onlinePaymentsEnabled ? 'checked' : ''}> ${esc(t(lang, 'a.onlineEnabled'))}</label></div>
            <p class="muted small">${esc(t(lang, 'a.paymentNote'))}</p>
          </section>

          <section class="admin-card pad">
            <h2>${esc(t(lang, 'a.offersTitle'))}</h2>
            <div class="field check"><label><input type="checkbox" name="bundleEnabled" value="1" ${s.bundle?.enabled !== false ? 'checked' : ''}> ${esc(t(lang, 'a.bundleEnabled'))}</label></div>
            <div class="field-row">
              <div class="field"><label>${esc(t(lang, 'a.bundleQty'))}</label><input name="bundleQty" type="number" min="2" max="20" value="${esc(s.bundle?.qty ?? 2)}"></div>
              <div class="field"><label>${esc(t(lang, 'a.bundlePercent'))}</label><input name="bundlePercent" type="number" min="0" max="50" value="${esc(s.bundle?.percent ?? 10)}"></div>
            </div>
            <p class="muted small">${esc(t(lang, 'a.bundleNote'))}</p>
            <p class="muted small">${esc(t(lang, 'a.discountsHint'))} <a class="text-link" href="/admin/discounts">${esc(t(lang, 'a.discounts'))}</a></p>
          </section>

          <section class="admin-card pad">
            <h2>${esc(t(lang, 'a.pixelTitle'))}</h2>
            <div class="field"><label>${esc(t(lang, 'a.pixelId'))}</label><input name="metaPixelId" dir="ltr" value="${esc(s.metaPixelId || '')}" placeholder="123456789012345"></div>
            <p class="muted small">${esc(t(lang, 'a.pixelNote'))}</p>
            <div class="field"><label>${esc(t(lang, 'a.feedUrl'))}</label><input dir="ltr" readonly value="${esc((ctx.origin || '') + '/feed/facebook.csv')}"></div>
          </section>

          <section class="admin-card pad">
            <h2>${esc(t(lang, 'a.paymentTitle'))}</h2>
            ${paymentStatusBox(ctx)}
            <div class="field"><label>${esc(t(lang, 'a.provider'))}</label>
              <select name="provider">${PROVIDERS.map((x) => `<option value="${x.id}" ${p.provider === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
            <div class="field"><label>${esc(t(lang, 'a.apiKey'))}</label><input name="apiKey" dir="ltr" value="${esc(p.apiKey || '')}" autocomplete="off"></div>
            <div class="field"><label>${esc(t(lang, 'a.publicKey'))}</label><input name="publicKey" dir="ltr" value="${esc(p.publicKey || '')}" autocomplete="off"></div>
            <div class="field"><label>${esc(t(lang, 'a.integrationId'))}</label><input name="integrationId" dir="ltr" value="${esc(p.integrationId || '')}"></div>
            <div class="field"><label>${esc(t(lang, 'a.iframeId'))}</label><input name="iframeId" dir="ltr" value="${esc(p.iframeId || '')}"></div>
            <div class="field"><label>${esc(t(lang, 'a.hmacSecret'))}</label><input name="hmacSecret" dir="ltr" value="${esc(p.hmacSecret || '')}" autocomplete="off"></div>
          </section>
        </div>
      </div>
      <section class="admin-card pad">
        <h2>${esc(t(lang, 'a.notifyTitle'))}</h2>
        <p class="muted small">${esc(t(lang, 'a.notifyNote'))}</p>
        <p class="pay-status ${nc.email.ready || nc.webhook.ready ? 'is-ok' : 'is-off'}">
          ${esc(t(lang, 'a.emailTo'))}: ${esc(nc.email.ready ? t(lang, 'a.ready') : t(lang, 'a.notReady'))} ·
          ${esc(t(lang, 'a.webhookUrl'))}: ${esc(nc.webhook.ready ? t(lang, 'a.ready') : t(lang, 'a.notReady'))}</p>
        <div class="field-row">
          <div class="field"><label>${esc(t(lang, 'a.emailTo'))}</label><input name="emailTo" dir="ltr" value="${esc(n.emailTo || '')}" placeholder="orders@noxxo.com"></div>
          <div class="field"><label>${esc(t(lang, 'a.smtpFrom'))}</label><input name="smtpFrom" dir="ltr" value="${esc(n.smtpFrom || '')}" placeholder="orders@noxxo.com"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${esc(t(lang, 'a.smtpHost'))}</label><input name="smtpHost" dir="ltr" value="${esc(n.smtpHost || '')}" placeholder="smtp.hostinger.com"></div>
          <div class="field"><label>${esc(t(lang, 'a.smtpPort'))}</label><input name="smtpPort" type="number" value="${esc(n.smtpPort || 587)}"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${esc(t(lang, 'a.smtpUser'))}</label><input name="smtpUser" dir="ltr" value="${esc(n.smtpUser || '')}" autocomplete="off"></div>
          <div class="field"><label>${esc(t(lang, 'a.smtpPass'))}</label><input name="smtpPass" type="password" dir="ltr" value="${esc(n.smtpPass || '')}" autocomplete="new-password"></div>
        </div>
        <div class="field check"><label><input type="checkbox" name="smtpSecure" value="1" ${n.smtpSecure ? 'checked' : ''}> ${esc(t(lang, 'a.smtpSecure'))}</label></div>
        <div class="field-row">
          <div class="field"><label>${esc(t(lang, 'a.webhookUrl'))}</label><input name="webhookUrl" dir="ltr" value="${esc(n.webhookUrl || '')}" placeholder="https://hooks.slack.com/services/..."></div>
          <div class="field"><label>${esc(t(lang, 'a.webhookSecret'))}</label><input name="webhookSecret" dir="ltr" value="${esc(n.webhookSecret || '')}" autocomplete="off"></div>
        </div>
        <div class="field-row">
          <div class="field"><button class="btn btn-ghost" type="button" data-test-notify data-csrf="${esc(ctx.csrf)}">${esc(t(lang, 'a.testNotify'))}</button>
            <span class="muted small" data-test-result></span></div>
        </div>
        <h3>${esc(t(lang, 'a.notifyLog'))}</h3>
        ${(ctx.db.notifications || []).length ? `<ul class="admin-timeline">${ctx.db.notifications.slice(0, 8).map((x) => `<li><b>${esc(x.order)}</b> <span class="muted small">${esc(fmtDateTime(x.at, lang))}</span><em>${x.results.map((r) => `${r.channel}: ${r.ok ? 'ok' : esc(r.error || 'fail')}`).join(' · ')}</em></li>`).join('')}</ul>` : `<p class="muted small">${esc(t(lang, 'a.noNotifyLog'))}</p>`}
      </section>
      <div class="admin-form-foot"><button class="btn btn-primary btn-lg" type="submit">${esc(t(lang, 'a.save'))}</button></div>
    </form>`;
  return adminLayout(ctx, { title: t(lang, 'a.settings'), body, active: 'settings', csrf: ctx.csrf });
}

export function printOrder(ctx, order) {
  const { lang } = ctx;
  return `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head>
<meta charset="utf-8"><title>${esc(order.number)}</title>
<link rel="stylesheet" href="/css/fonts.css"><link rel="stylesheet" href="/css/style.css"></head>
<body class="print-sheet">
  <header class="print-head"><span class="logo">NOXXO</span><div>${esc(order.number)}<br>${esc(fmtDate(order.createdAt, lang))}</div></header>
  <h1>${esc(t(lang, 'a.orderDetail'))}</h1>
  <p><b>${esc(order.customer.name)}</b> · ${esc(order.customer.phone)}<br>
     ${esc(order.customer.address)}, ${esc(order.customer.city)}, ${esc(order.customer.gov)}</p>
  <table class="size-table"><thead><tr><th>${esc(t(lang, 'a.productName'))}</th><th>${esc(t(lang, 'a.size'))}</th><th>${esc(t(lang, 'a.qty'))}</th><th>${esc(t(lang, 'common.total'))}</th></tr></thead>
  <tbody>${order.items.map((it) => `<tr><td>${esc(it.code)} — ${esc(it.name[lang] || it.name.en)}</td><td>${esc(it.size)}</td><td>${it.qty}</td><td>${esc(money(it.price * it.qty, lang))}</td></tr>`).join('')}</tbody></table>
  <p class="print-total">${esc(t(lang, 'common.total'))}: <b>${esc(money(order.total, lang))}</b> · ${esc(t(lang, order.payment.method === 'cod' ? 'payment.cod' : 'payment.online'))}</p>
  ${order.customer.notes ? `<p>${esc(order.customer.notes)}</p>` : ''}
  <script>window.print()</script>
</body></html>`;
}

// WhatsApp order confirmation: opens WhatsApp with the order ready to send. The shop owner presses send.
export function waConfirmUrl(ctx, order) {
  const { lang } = ctx;
  const phone = String(order.customer.phone || '').replace(/\D/g, '').replace(/^0/, '');
  const num = `20${phone}`;
  const lines = (order.items || []).map((it) => {
    const color = it.colorName ? ` / ${it.colorName[lang] || it.colorName.en}` : '';
    return `• ${it.name[lang] || it.name.en} — ${it.size}${color} ×${it.qty}`;
  });
  const text = lang === 'ar'
    ? [
      `أهلاً ${order.customer.name}، أوردرك من NOXXO ${order.number} اتأكد.`,
      ...lines,
      `الإجمالي: ${money(order.total, lang)} — الدفع عند الاستلام.`,
      `التوصيل: ${order.customer.gov}${order.shippingDays ? ` خلال ${order.shippingDays} أيام` : ''}.`,
      'لو حابب تعدّل أي حاجة، رد على الرسالة دي.',
    ].join('\n')
    : [
      `Hi ${order.customer.name}, your NOXXO order ${order.number} is confirmed.`,
      ...lines,
      `Total: ${money(order.total, lang)} — cash on delivery.`,
      `Delivery: ${order.customer.gov}${order.shippingDays ? ` in ${order.shippingDays} days` : ''}.`,
      'Reply here if you want to change anything.',
    ].join('\n');
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
}

// Sales analytics from real orders only. Cancelled and returned orders are excluded from sales.
export function reportsPage(ctx) {
  const { lang } = ctx;
  const orders = (ctx.db.orders || []).slice();
  const isDead = (o) => o.status === 'cancelled' || o.status === 'returned';
  const live = orders.filter((o) => !isDead(o));
  const totalSales = live.reduce((n, o) => n + Number(o.total || 0), 0);
  const aov = live.length ? Math.round(totalSales / live.length) : 0;
  const cancelled = orders.filter((o) => o.status === 'cancelled');
  const returned = orders.filter((o) => o.status === 'returned');
  const deadValue = [...cancelled, ...returned].reduce((n, o) => n + Number(o.total || 0), 0);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  // Local calendar keys: toISOString would shift the day for UTC+ timezones.
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(startOfToday.getTime() - i * 86400000);
    days.push({ key: dayKey(d), label: `${d.getDate()}/${d.getMonth() + 1}`, revenue: 0, orders: 0 });
  }
  const dayMap = new Map(days.map((d) => [d.key, d]));
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(startOfToday.getFullYear(), startOfToday.getMonth() - i, 1);
    months.push({ key: monthKey(d), label: `${d.getMonth() + 1}/${d.getFullYear()}`, revenue: 0, orders: 0 });
  }
  const monthMap = new Map(months.map((m) => [m.key, m]));

  const best = new Map();
  const statusCount = new Map(STATUSES.map((s) => [s, 0]));
  for (const o of orders) statusCount.set(o.status, (statusCount.get(o.status) || 0) + 1);
  for (const o of live) {
    const created = new Date(o.createdAt);
    const d = dayMap.get(dayKey(created));
    if (d) { d.revenue += Number(o.total || 0); d.orders += 1; }
    const m = monthMap.get(monthKey(created));
    if (m) { m.revenue += Number(o.total || 0); m.orders += 1; }
    for (const it of o.items || []) {
      const k = it.code || it.productId || '—';
      const rec = best.get(k) || { code: k, name: it.name, units: 0, revenue: 0 };
      rec.units += Number(it.qty || 0);
      rec.revenue += Number(it.price || 0) * Number(it.qty || 0);
      best.set(k, rec);
    }
  }
  const bestList = [...best.values()].sort((a, b) => b.units - a.units).slice(0, 8);
  const maxDay = Math.max(1, ...days.map((d) => d.revenue));
  const maxMonth = Math.max(1, ...months.map((m) => m.revenue));
  const kpi = (label, value, cls = '') => `<div class="kpi ${cls}"><span>${esc(label)}</span><b>${value}</b></div>`;

  const body = `
    ${orders.length ? '' : `<div class="admin-note">${esc(t(lang, 'a.noSalesYet'))}</div>`}
    <div class="kpi-grid">
      ${kpi(t(lang, 'a.totalSales'), esc(money(totalSales, lang)))}
      ${kpi(t(lang, 'a.ordersCount'), live.length)}
      ${kpi(t(lang, 'a.aov'), esc(money(aov, lang)))}
      ${kpi(t(lang, 'a.cancelledReturned'), `${cancelled.length} / ${returned.length}`, cancelled.length || returned.length ? 'is-warn' : '')}
    </div>

    <div class="admin-cols">
      <section class="admin-card pad">
        <h2>${esc(t(lang, 'a.revenueByDay'))}</h2>
        <div class="bar-chart">
          ${days.map((d) => `<div class="bar-col" title="${esc(d.label)} · ${esc(money(d.revenue, lang))}">
            <span class="bar-fill" style="height:${Math.max(2, Math.round((d.revenue / maxDay) * 100))}%"></span>
            <em>${esc(d.label)}</em>
          </div>`).join('')}
        </div>
      </section>
      <section class="admin-card pad">
        <h2>${esc(t(lang, 'a.revenueByMonth'))}</h2>
        <div class="bar-chart">
          ${months.map((m) => `<div class="bar-col" title="${esc(m.label)} · ${esc(money(m.revenue, lang))}">
            <span class="bar-fill" style="height:${Math.max(2, Math.round((m.revenue / maxMonth) * 100))}%"></span>
            <em>${esc(m.label)}</em>
          </div>`).join('')}
        </div>
      </section>
    </div>

    <section class="admin-card pad">
      <h2>${esc(t(lang, 'a.bestSellers'))}</h2>
      ${bestList.length ? `<div class="table-wrap"><table class="admin-table">
        <thead><tr><th>${esc(t(lang, 'a.productName'))}</th><th>${esc(t(lang, 'a.units'))}</th><th>${esc(t(lang, 'common.total'))}</th></tr></thead>
        <tbody>${bestList.map((b) => `<tr>
          <td>${esc(b.name?.[lang] || b.name?.en || b.code)}<br><span class="muted small">${esc(b.code)}</span></td>
          <td>${b.units}</td><td>${esc(money(b.revenue, lang))}</td></tr>`).join('')}
        </tbody></table></div>` : `<p class="muted">${esc(t(lang, 'a.noSalesYet'))}</p>`}
    </section>

    <section class="admin-card pad">
      <h2>${esc(t(lang, 'a.status'))}</h2>
      <div class="chips">
        ${STATUSES.map((s) => `<span class="chip">${esc(t(lang, `status.${s}`))}: ${statusCount.get(s) || 0}</span>`).join('')}
      </div>
      ${deadValue ? `<p class="muted small">${esc(t(lang, 'a.cancelledReturned'))}: ${esc(money(deadValue, lang))}</p>` : ''}
      <p class="muted small">${esc(t(lang, 'a.salesNote'))}</p>
    </section>`;
  return adminLayout(ctx, { title: t(lang, 'a.reports'), body, active: 'reports', csrf: ctx.csrf });
                                                                                                               }
