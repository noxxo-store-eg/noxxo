// New-order notifications: SMTP email and/or a webhook POST.
// Both need only the owner's own credentials; nothing is sent until they are set.
import net from 'node:net';
import tls from 'node:tls';

// ---------- minimal SMTP client ----------
class Smtp {
  constructor(socket) { this.sock = socket; this.buf = ''; this.waiters = []; this.closed = false;
    socket.setEncoding('utf8');
    socket.on('data', (d) => { this.buf += d; this.drain(); });
    socket.on('close', () => { this.closed = true; this.drain(); });
    socket.on('error', (e) => { this.closed = true; this.error = e; this.drain(); });
  }
  drain() {
    while (this.waiters.length) {
      const m = this.buf.match(/^([\s\S]*?)(\d{3}) ([\s\S]*?)\r?\n/);
      if (!m) {
        if (this.closed) { const w = this.waiters.shift(); w.reject(this.error || new Error('smtp closed')); continue; }
        return;
      }
      const rest = this.buf.slice(m[0].length);
      const lines = m[1];
      this.buf = rest;
      const w = this.waiters.shift();
      w.resolve({ code: Number(m[2]), text: (lines + m[3]).trim() });
    }
  }
  read() { return new Promise((resolve, reject) => { this.waiters.push({ resolve, reject }); this.drain(); }); }
  write(line) { this.sock.write(line + '\r\n'); }
  async cmd(line, expect) {
    this.write(line);
    const r = await this.read();
    if (expect && r.code !== expect) throw new Error(`SMTP ${line.split(' ')[0]} failed: ${r.code} ${r.text}`);
    return r;
  }
  upgrade() {
    const s = tls.connect({ socket: this.sock, servername: this.host });
    return new Promise((resolve, reject) => {
      s.once('secureConnect', () => resolve(new Smtp(s)));
      s.once('error', reject);
    });
  }
  close() { try { this.sock.end('QUIT\r\n'); } catch {} }
}

function connect({ host, port, secure }) {
  return new Promise((resolve, reject) => {
    const opts = { host, port };
    const sock = secure ? tls.connect({ ...opts, servername: host }) : net.connect(opts);
    const evt = secure ? 'secureConnect' : 'connect';
    sock.setTimeout(15000, () => { sock.destroy(new Error('SMTP timeout')); });
    sock.once(evt, () => resolve(sock));
    sock.once('error', reject);
  });
}

export async function sendMail(cfg, { to, subject, text }) {
  const socket = await connect({ host: cfg.host, port: Number(cfg.port) || (cfg.secure ? 465 : 587), secure: Boolean(cfg.secure) });
  let smtp = new Smtp(socket);
  try {
    const greeting = await smtp.read();
    if (greeting.code !== 220) throw new Error(`SMTP greeting ${greeting.code}`);
    const ehlo = await smtp.cmd(`EHLO ${cfg.helo || 'noxxo.local'}`, 250);
    const offersStartTls = /STARTTLS/i.test(ehlo.text);
    if (!cfg.secure && cfg.starttls !== false && offersStartTls) {
      await smtp.cmd('STARTTLS', 220);
      smtp = await smtp.upgrade();
      await smtp.cmd(`EHLO ${cfg.helo || 'noxxo.local'}`, 250);
    }
    if (cfg.user) {
      await smtp.cmd('AUTH LOGIN', 334);
      await smtp.cmd(Buffer.from(cfg.user).toString('base64'), 334);
      await smtp.cmd(Buffer.from(cfg.pass).toString('base64'), 235);
    }
    const from = cfg.from || cfg.user;
    await smtp.cmd(`MAIL FROM:<${from}>`, 250);
    await smtp.cmd(`RCPT TO:<${to}>`, 250);
    await smtp.cmd('DATA', 354);
    const body = [
      `From: ${cfg.fromName || 'NOXXO'} <${from}>`,
      `To: <${to}>`,
      `Subject: ${subject}`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="utf-8"',
      'Content-Transfer-Encoding: base64',
      '',
      Buffer.from(text, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n'),
    ].join('\r\n');
    smtp.write(body);
    const done = await smtp.cmd('.', 250);
    if (done.code !== 250) throw new Error(`SMTP DATA ${done.code}`);
    return { ok: true };
  } finally {
    smtp.close();
  }
}

// ---------- message ----------
export function buildMessage(order, settings) {
  const lines = order.items.map((it) =>
    `• ${it.code} — ${it.name.ar} / ${it.name.en} — ${it.size} ×${it.qty} — ${it.price * it.qty} EGP`);
  const text = [
    `أوردر جديد ${order.number}`,
    `New order ${order.number}`,
    '',
    `العميل: ${order.customer.name}`,
    `الموبايل: ${order.customer.phone}`,
    `العنوان: ${order.customer.address}, ${order.customer.city}, ${order.customer.gov}`,
    order.customer.notes ? `ملاحظات: ${order.customer.notes}` : '',
    '',
    ...lines,
    '',
    `الشحن: ${order.shipping} EGP`,
    order.discount && order.discount.amount ? `الخصم: ${order.discount.amount} EGP (${order.discount.code})` : '',
    `الإجمالي: ${order.total} EGP`,
    `الدفع: ${order.payment.method === 'cod' ? 'الدفع عند الاستلام' : 'أونلاين'}`,
    '',
    `${settings.storeName || 'NOXXO'}`,
  ].filter(Boolean).join('\n');
  return { subject: `NOXXO — أوردر جديد ${order.number} (${order.total} EGP)`, text };
}

// ---------- config + dispatch ----------
export function config(settings) {
  const n = settings.notifications || {};
  const email = {
    to: (n.emailTo || '').trim(),
    host: (n.smtpHost || '').trim(),
    port: Number(n.smtpPort) || 587,
    secure: Boolean(n.smtpSecure),
    starttls: n.smtpStarttls !== false,
    user: (n.smtpUser || '').trim(),
    pass: n.smtpPass || '',
    from: (n.smtpFrom || '').trim(),
    fromName: settings.storeName || 'NOXXO',
  };
  email.ready = Boolean(email.to && email.host && (!email.user || email.pass));
  const webhook = { url: (n.webhookUrl || '').trim(), secret: (n.webhookSecret || '').trim() };
  webhook.ready = /^https?:\/\//.test(webhook.url);
  return { email, webhook };
}

export async function sendWebhook(webhook, order, settings) {
  const res = await fetch(webhook.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(webhook.secret ? { 'X-NOXXO-Secret': webhook.secret } : {}) },
    body: JSON.stringify({
      event: 'order.created',
      store: settings.storeName || 'NOXXO',
      order: {
        number: order.number, total: order.total, currency: 'EGP', status: order.status,
        payment: order.payment, customer: order.customer,
        items: order.items.map((i) => ({ code: i.code, name: i.name, size: i.size, qty: i.qty, price: i.price })),
        createdAt: order.createdAt,
      },
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`webhook ${res.status}`);
  return { ok: true };
}

// Sends every configured channel. Never throws: returns per-channel results.
export async function dispatch(settings, order) {
  const cfg = config(settings);
  const { subject, text } = buildMessage(order, settings);
  const results = [];
  if (cfg.email.ready) {
    try { await sendMail(cfg.email, { to: cfg.email.to, subject, text }); results.push({ channel: 'email', ok: true }); }
    catch (e) { results.push({ channel: 'email', ok: false, error: e.message }); }
  }
  if (cfg.webhook.ready) {
    try { await sendWebhook(cfg.webhook, order, settings); results.push({ channel: 'webhook', ok: true }); }
    catch (e) { results.push({ channel: 'webhook', ok: false, error: e.message }); }
  }
  return { results, subject, text };
}
