// Storefront interactions. Progressive: every page works without JS.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- toast ----------
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
  }

  // ---------- mobile nav ----------
  const nav = $('#mobile-nav');
  const openNav = () => { if (nav) { nav.hidden = false; document.body.style.overflow = 'hidden'; } };
  const closeNav = () => { if (nav) { nav.hidden = true; document.body.style.overflow = ''; } };
  $$('[data-nav-open]').forEach((b) => b.addEventListener('click', openNav));
  $$('[data-nav-close]').forEach((b) => b.addEventListener('click', closeNav));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });

  // ---------- demo bar ----------
  const demo = $('#demobar');
  if (demo) {
    if (sessionStorage.getItem('noxxo-demo-hidden') === '1') demo.remove();
    const btn = $('[data-dismiss-demo]', demo);
    if (btn) btn.addEventListener('click', () => { sessionStorage.setItem('noxxo-demo-hidden', '1'); demo.remove(); });
  }

  // ---------- gallery ----------
  const mainImg = $('#gallery-main');
  if (mainImg) {
    $$('[data-gallery]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mainImg.src = btn.dataset.gallery;
        $$('[data-gallery]').forEach((b) => b.classList.remove('is-on'));
        btn.classList.add('is-on');
      });
    });
  }

  // ---------- qty steppers ----------
  $$('.qty').forEach((box) => {
    const input = $('input', box);
    if (!input) return;
    $$('[data-qty]', box).forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = Number(btn.dataset.qty);
        const min = Number(input.min || 1);
        const max = Number(input.max || 20);
        const next = Math.max(min, Math.min(max, (Number(input.value) || min) + step));
        input.value = next;
      });
    });
  });

  // ---------- cart badge ----------
  function setCount(n) {
    const el = $('[data-cart-count]');
    if (!el) return;
    el.textContent = String(n);
    el.hidden = !n;
  }

  // ---------- add to cart ----------
  const buyForm = $('[data-buy-form]');
  if (buyForm) {
    buyForm.addEventListener('submit', async (e) => {
      const submitter = e.submitter;
      if (submitter && submitter.name === 'buy') return; // let the browser post and go to checkout
      e.preventDefault();
      const sizeInput = $('input[name="size"]:checked', buyForm);
      if (!sizeInput && $('input[name="size"][required]', buyForm)) {
        toast(buyForm.dataset.pickSize || 'اختر المقاس');
        return;
      }
      const data = new URLSearchParams(new FormData(buyForm));
      try {
        const res = await fetch('/cart/add', {
          method: 'POST', body: data,
          headers: { Accept: 'application/json', 'X-Requested-With': 'fetch', 'Content-Type': 'application/x-www-form-urlencoded' },
        });
        const json = await res.json();
        if (json.ok) {
          setCount(json.count);
          toast(buyForm.dataset.added || 'تمت الإضافة للسلة');
        } else {
          toast(buyForm.dataset.pickSize || 'اختر المقاس');
        }
      } catch {
        buyForm.submit();
      }
    });
  }

  // ---------- newsletter ----------
  const news = $('[data-newsletter]');
  if (news) {
    news.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('input[name="email"]', news);
      try {
        const res = await fetch('/newsletter', {
          method: 'POST', body: new URLSearchParams(new FormData(news)),
          headers: { Accept: 'application/json', 'X-Requested-With': 'fetch', 'Content-Type': 'application/x-www-form-urlencoded' },
        });
        const json = await res.json();
        if (json.result === 'ok') { toast(news.dataset.ok || 'تم'); input.value = ''; }
        else if (json.result === 'exists') toast(news.dataset.exists || 'مشترك بالفعل');
        else toast(news.dataset.err || 'بريد غير صحيح');
      } catch {
        news.submit();
      }
    });
  }

  // ---------- checkout: live shipping ----------
  const checkout = $('[data-checkout]');
  if (checkout) {
    const select = $('[data-gov-select]', checkout);
    const feeEl = $('[data-ship-fee]', checkout);
    const totalEl = $('[data-total]', checkout);
    const daysEl = $('[data-ship-days]', checkout);
    const subtotal = Number(checkout.dataset.subtotal || 0);
    const discount = Number(checkout.dataset.discount || 0);
    const threshold = Number(checkout.dataset.threshold || 0);
    const mirror = $('[data-total-mirror]');
    const fmt = (n) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
    const currency = checkout.dataset.currency || 'ج.م';
    const freeLabel = checkout.dataset.free || 'مجاني';
    const calc = () => {
      const opt = select.options[select.selectedIndex];
      if (!opt || !opt.value) {
        if (feeEl) feeEl.textContent = checkout.dataset.atCheckout || '';
        if (totalEl) totalEl.textContent = `${fmt(subtotal - discount)} ${currency}`;
        if (mirror) mirror.textContent = `${fmt(subtotal - discount)} ${currency}`;
        if (daysEl) daysEl.textContent = '';
        return;
      }
      const fee = Number(opt.dataset.fee || 0);
      const days = opt.dataset.days || '';
      const free = threshold > 0 && subtotal >= threshold;
      const ship = free ? 0 : fee;
      if (feeEl) feeEl.textContent = free ? freeLabel : `${fmt(ship)} ${currency}`;
      if (totalEl) totalEl.textContent = `${fmt(subtotal - discount + ship)} ${currency}`;
      if (mirror) mirror.textContent = `${fmt(subtotal - discount + ship)} ${currency}`;
      if (daysEl) daysEl.textContent = days ? (checkout.dataset.daysText || '').replace('__D__', days) : '';
    };
    if (select) { select.addEventListener('change', calc); calc(); }
  }

  // ---------- sticky buy bar (mobile product page) ----------
  const sticky = $('[data-sticky-buy]');
  const buyActions = $('.buy-actions');
  if (sticky && buyActions && 'IntersectionObserver' in window) {
    const ioSticky = new IntersectionObserver(([en]) => {
      sticky.classList.toggle('is-hidden', en.isIntersecting);
    }, { threshold: 0 });
    ioSticky.observe(buyActions);
  }

  // ---------- reveal on scroll ----------
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -60px 0px' });
    $$('.section, .pcard, .coll-tile').forEach((el) => io.observe(el));
  }
})();
