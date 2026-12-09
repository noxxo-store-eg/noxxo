// Seed data for a fresh install. Everything here is placeholder data, editable from the dashboard.
import crypto from 'node:crypto';

export const CATEGORIES = [
  { slug: 'hoodies', name: { ar: 'هوديز', en: 'Hoodies' }, image: '/img/c/hoodies.png' },
  { slug: 'tees', name: { ar: 'تيشيرتات أوفرسايز', en: 'Oversized tees' }, image: '/img/c/tees.png' },
  { slug: 'sweatshirts', name: { ar: 'سويت شيرتس', en: 'Sweatshirts' }, image: '/img/c/sweatshirts.png' },
  { slug: 'essentials', name: { ar: 'إساسنشالز', en: 'Essentials' }, image: '/img/c/essentials.png' },
];

const C = {
  black: { ar: 'أسود', en: 'Black', hex: '#111111' },
  white: { ar: 'أبيض', en: 'White', hex: '#f2f0eb' },
  charcoal: { ar: 'رمادي فحمي', en: 'Charcoal', hex: '#2b2b2b' },
  olive: { ar: 'أوليف', en: 'Olive', hex: '#6f7f46' },
};

const sizes = (stocks) => ['S', 'M', 'L', 'XL', 'XXL'].map((size, i) => ({ size, stock: stocks[i] }));

export const PRODUCTS = [
  {
    code: 'HOOD-001', slug: 'oversized-black-hoodie', category: 'hoodies',
    name: { ar: 'هودي أوفرسايز أسود', en: 'Oversized Black Hoodie' },
    desc: {
      ar: 'هودي أوفرسايز بقصة واسعة من غير ما تبقى مقطوعة. قطن تقيل، كابوشة مبطنة، وجيب كنجر. اللبس اللي تلبسه كل يوم.',
      en: 'An oversized hoodie that stays oversized without looking sloppy. Heavyweight cotton, lined hood, kangaroo pocket. The one you reach for daily.',
    },
    highlights: {
      ar: ['قطن تقيل 400 جرام', 'قصة أوفرسايز بكتف مسقوطة', 'كابوشة مبطنة وجيب كنجر'],
      en: ['400 gsm heavyweight cotton', 'Oversized cut, dropped shoulder', 'Lined hood, kangaroo pocket'],
    },
    specs: {
      fabric: { ar: 'قطن 100% — 400 جرام', en: '100% cotton — 400 gsm' },
      fit: { ar: 'أوفرسايز — خد مقاسك المعتاد', en: 'Oversized — take your usual size' },
      care: { ar: 'غسيل بارد مقلوب، بدون مجفف', en: 'Cold wash inside out, no tumble dry' },
    },
    price: 1299, compareAt: 0, badge: 'new', featured: true,
    sizes: sizes([6, 10, 14, 9, 3]),
    colors: [C.black, C.charcoal],
    images: ['/img/p/hood-001-1.png', '/img/p/hood-001-2.png', '/img/p/hood-001-3.png'],
  },
  {
    code: 'HOOD-002', slug: 'olive-hoodie', category: 'hoodies',
    name: { ar: 'هودي أوليف', en: 'Olive Hoodie' },
    desc: {
      ar: 'نفس قصة الهودي الأوفرسايز بلون الأوليف اللي بيميز NOXXO. تفاصيل هادية: شريط أوليف على الكم وتطريز صغير.',
      en: "The same oversized cut in NOXXO's olive. Quiet details: olive tape on the sleeve and a small embroidered mark.",
    },
    highlights: {
      ar: ['نفس قصة الهودي الأوفرسايز', 'لون أوليف NOXXO', 'شريط على الكم وتطريز صغير'],
      en: ['Same oversized cut as the black hoodie', 'The NOXXO olive', 'Sleeve tape and a small embroidered mark'],
    },
    specs: {
      fabric: { ar: 'قطن 100% — 400 جرام', en: '100% cotton — 400 gsm' },
      fit: { ar: 'أوفرسايز — خد مقاسك المعتاد', en: 'Oversized — take your usual size' },
      care: { ar: 'غسيل بارد مقلوب، بدون مجفف', en: 'Cold wash inside out, no tumble dry' },
    },
    price: 1399, compareAt: 0, badge: 'best', featured: true,
    sizes: sizes([4, 8, 11, 6, 2]),
    colors: [C.olive],
    images: ['/img/p/hood-002-1.png', '/img/p/hood-002-2.png', '/img/p/hood-002-3.png'],
  },
  {
    code: 'TEE-001', slug: 'oversized-white-tee', category: 'tees',
    name: { ar: 'تيشيرت أوفرسايز أبيض', en: 'Oversized White Tee' },
    desc: {
      ar: 'تيشيرت قطن تقيل بقصة واسعة وكتف مسقوطة. أبيض نضيف مش شفاف، ومقاوم للغسيل.',
      en: 'Heavyweight cotton tee with a wide body and dropped shoulder. A clean white that stays opaque wash after wash.',
    },
    highlights: {
      ar: ['قطن تقيل 240 جرام', 'أبيض مش شفاف', 'كتف مسقوطة ورقبة مضبوطة'],
      en: ['240 gsm heavyweight cotton', 'Opaque white', 'Dropped shoulder, ribbed collar'],
    },
    specs: {
      fabric: { ar: 'قطن 100% — 240 جرام', en: '100% cotton — 240 gsm' },
      fit: { ar: 'أوفرسايز — خد مقاسك المعتاد', en: 'Oversized — take your usual size' },
      care: { ar: 'غسيل بارد، بدون مجفف', en: 'Cold wash, no tumble dry' },
    },
    price: 649, compareAt: 0, badge: 'new', featured: true,
    sizes: sizes([9, 15, 18, 12, 5]),
    colors: [C.white, C.black],
    images: ['/img/p/tee-001-1.png', '/img/p/tee-001-2.png', '/img/p/tee-001-3.png'],
  },
  {
    code: 'TEE-002', slug: 'graphic-black-tee', category: 'tees',
    name: { ar: 'تيشيرت جرافيك أسود', en: 'Graphic Black Tee' },
    desc: {
      ar: 'تيشيرت أسود بجرافيك مطبوع على الصدر. طبعة مات مش لامعة، وبتستحمل الغسيل.',
      en: 'Black tee with a chest graphic. Matte print, not glossy, built to survive the wash.',
    },
    highlights: {
      ar: ['طبعة مات على الصدر', 'قطن تقيل 240 جرام', 'بتستحمل الغسيل'],
      en: ['Matte chest print', '240 gsm cotton', 'Holds up in the wash'],
    },
    specs: {
      fabric: { ar: 'قطن 100% — 240 جرام', en: '100% cotton — 240 gsm' },
      fit: { ar: 'أوفرسايز — خد مقاسك المعتاد', en: 'Oversized — take your usual size' },
      care: { ar: 'غسيل بارد مقلوب، بدون مجفف', en: 'Cold wash inside out, no tumble dry' },
    },
    price: 699, compareAt: 0, badge: '', featured: false,
    sizes: sizes([7, 12, 9, 4, 0]),
    colors: [C.black],
    images: ['/img/p/tee-002-1.png', '/img/p/tee-002-2.png', '/img/p/tee-002-3.png'],
  },
  {
    code: 'SWT-001', slug: 'charcoal-sweatshirt', category: 'sweatshirts',
    name: { ar: 'سويت شيرت رمادي فحمي', en: 'Charcoal Sweatshirt' },
    desc: {
      ar: 'سويت شيرت بقصة مستقيمة وخامة تقيلة. بيشتغل لوحده أو تحت جاكيت.',
      en: 'A straight-cut sweatshirt in a heavy fabric. Works on its own or under a jacket.',
    },
    highlights: {
      ar: ['قصة مستقيمة', 'خامة تقيلة وناعمة من جوه', 'بيشتغل لوحده أو تحت جاكيت'],
      en: ['Straight cut', 'Heavy fabric, soft inside', 'Wears alone or under a jacket'],
    },
    specs: {
      fabric: { ar: 'قطن مخلوط — 380 جرام', en: 'Cotton blend — 380 gsm' },
      fit: { ar: 'قصة مستقيمة — خد مقاسك المعتاد', en: 'Straight fit — take your usual size' },
      care: { ar: 'غسيل بارد مقلوب، بدون مجفف', en: 'Cold wash inside out, no tumble dry' },
    },
    price: 999, compareAt: 0, badge: '', featured: false,
    sizes: sizes([5, 9, 10, 7, 3]),
    colors: [C.charcoal],
    images: ['/img/p/swt-001-1.png', '/img/p/swt-001-2.png', '/img/p/swt-001-3.png'],
  },
  {
    code: 'SWT-002', slug: 'black-sweatshirt', category: 'sweatshirts',
    name: { ar: 'سويت شيرت أسود', en: 'Black Sweatshirt' },
    desc: {
      ar: 'السويت شيرت الأساسي بالأسود. قصة نضيفة، حردة رقبة مضبوطة، وشريط أوليف صغير.',
      en: 'The basic sweatshirt in black. Clean cut, proper ribbed collar, a small olive tab.',
    },
    highlights: {
      ar: ['أسود أساسي', 'حردة رقبة مضبوطة', 'شريط أوليف صغير'],
      en: ['The basic black', 'Proper ribbed collar', 'Small olive tab'],
    },
    specs: {
      fabric: { ar: 'قطن مخلوط — 380 جرام', en: 'Cotton blend — 380 gsm' },
      fit: { ar: 'قصة مستقيمة — خد مقاسك المعتاد', en: 'Straight fit — take your usual size' },
      care: { ar: 'غسيل بارد مقلوب، بدون مجفف', en: 'Cold wash inside out, no tumble dry' },
    },
    price: 999, compareAt: 0, badge: 'best', featured: true,
    sizes: sizes([3, 7, 12, 8, 4]),
    colors: [C.black, C.charcoal],
    images: ['/img/p/swt-002-1.png', '/img/p/swt-002-2.png', '/img/p/swt-002-3.png'],
  },
  {
    code: 'ESS-001', slug: 'noxxo-cap', category: 'essentials',
    name: { ar: 'كاب NOXXO', en: 'NOXXO Cap' },
    desc: {
      ar: 'كاب قطن بقصة كلاسيكية وتطريز NOXXO صغير على المقدمة. قابل للتعديل من ورا.',
      en: 'Cotton cap with a classic shape and a small embroidered NOXXO on the front. Adjustable at the back.',
    },
    highlights: {
      ar: ['قطن بقصة كلاسيكية', 'تطريز NOXXO على المقدمة', 'قابل للتعديل من ورا'],
      en: ['Classic cotton shape', 'Embroidered NOXXO on the front', 'Adjustable at the back'],
    },
    specs: {
      fabric: { ar: 'قطن 100%', en: '100% cotton' },
      fit: { ar: 'مقاس واحد — قابل للتعديل', en: 'One size — adjustable' },
      care: { ar: 'مسح بقطعة مبللة، بدون غسيل', en: 'Spot clean, do not machine wash' },
    },
    price: 449, compareAt: 0, badge: '', featured: false,
    sizes: [{ size: 'ONE', stock: 20 }],
    colors: [C.black, C.olive],
    images: ['/img/p/ess-001-1.png', '/img/p/ess-001-2.png', '/img/p/ess-001-3.png'],
  },
  {
    code: 'ESS-002', slug: 'noxxo-tote', category: 'essentials',
    name: { ar: 'توت باج NOXXO', en: 'NOXXO Tote' },
    desc: {
      ar: 'شنطة قماش تقيلة بحمالة طويلة. بتشيل اللابتوب والكتب والدنيا.',
      en: 'A heavy canvas tote with long handles. Laptop, books, everything.',
    },
    highlights: {
      ar: ['قماش تقيل', 'حمالة طويلة', 'بيشيل لابتوب ودفاتر'],
      en: ['Heavy canvas', 'Long handles', 'Laptop and books fit'],
    },
    specs: {
      fabric: { ar: 'كانفاس تقيل', en: 'Heavy canvas' },
      fit: { ar: 'مقاس واحد', en: 'One size' },
      care: { ar: 'غسيل بارد، بدون مجفف', en: 'Cold wash, no tumble dry' },
    },
    price: 399, compareAt: 0, badge: '', featured: false,
    sizes: [{ size: 'ONE', stock: 14 }],
    colors: [C.black, C.white],
    images: ['/img/p/ess-002-1.png', '/img/p/ess-002-2.png', '/img/p/ess-002-3.png'],
  },
];

// Shipping: editable starting values, NOT negotiated rates. Set real ones in the dashboard.
const zoneA = { fee: 50, days: 2 };   // Greater Cairo
const zoneB = { fee: 65, days: 3 };   // Delta + canal
const zoneC = { fee: 80, days: 4 };   // Upper Egypt
const zoneD = { fee: 110, days: 6 };  // Red Sea, Sinai, far west

export const GOVERNORATES = [
  { gov: { ar: 'القاهرة', en: 'Cairo' }, ...zoneA },
  { gov: { ar: 'الجيزة', en: 'Giza' }, ...zoneA },
  { gov: { ar: 'القليوبية', en: 'Qalyubia' }, ...zoneA },
  { gov: { ar: 'الإسكندرية', en: 'Alexandria' }, ...zoneB },
  { gov: { ar: 'الدقهلية', en: 'Dakahlia' }, ...zoneB },
  { gov: { ar: 'الشرقية', en: 'Sharqia' }, ...zoneB },
  { gov: { ar: 'الغربية', en: 'Gharbia' }, ...zoneB },
  { gov: { ar: 'المنوفية', en: 'Monufia' }, ...zoneB },
  { gov: { ar: 'البحيرة', en: 'Beheira' }, ...zoneB },
  { gov: { ar: 'كفر الشيخ', en: 'Kafr El Sheikh' }, ...zoneB },
  { gov: { ar: 'دمياط', en: 'Damietta' }, ...zoneB },
  { gov: { ar: 'بورسعيد', en: 'Port Said' }, ...zoneB },
  { gov: { ar: 'الإسماعيلية', en: 'Ismailia' }, ...zoneB },
  { gov: { ar: 'السويس', en: 'Suez' }, ...zoneB },
  { gov: { ar: 'الفيوم', en: 'Fayoum' }, ...zoneC },
  { gov: { ar: 'بني سويف', en: 'Beni Suef' }, ...zoneC },
  { gov: { ar: 'المنيا', en: 'Minya' }, ...zoneC },
  { gov: { ar: 'أسيوط', en: 'Asyut' }, ...zoneC },
  { gov: { ar: 'سوهاج', en: 'Sohag' }, ...zoneC },
  { gov: { ar: 'قنا', en: 'Qena' }, ...zoneC },
  { gov: { ar: 'الأقصر', en: 'Luxor' }, ...zoneC },
  { gov: { ar: 'أسوان', en: 'Aswan' }, ...zoneC },
  { gov: { ar: 'البحر الأحمر', en: 'Red Sea' }, ...zoneD },
  { gov: { ar: 'جنوب سيناء', en: 'South Sinai' }, ...zoneD },
  { gov: { ar: 'شمال سيناء', en: 'North Sinai' }, ...zoneD },
  { gov: { ar: 'مطروح', en: 'Matrouh' }, ...zoneD },
  { gov: { ar: 'الوادي الجديد', en: 'New Valley' }, ...zoneD },
];

export function seedDb() {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    settings: {
      storeName: 'NOXXO',
      slogan: { ar: 'اكسر المألوف', en: 'BREAK THE ORDINARY' },
      announcement: {
        ar: 'شحن لكل محافظات مصر · الدفع عند الاستلام متاح',
        en: 'Shipping across Egypt · Cash on delivery available',
      },
      whatsapp: '201080156381',
      instagram: 'noxxo',
      email: '',
      codEnabled: true,
      onlinePaymentsEnabled: false,
      demoBanner: true,
      freeShippingThreshold: 2500,
      lowStockThreshold: 5,
      // Quantity offer: N pieces or more = X% off the subtotal. Real rule, applied in the cart.
      bundle: { enabled: true, qty: 2, percent: 10 },
      // Meta pixel id (numbers only). Empty = no pixel is loaded at all.
      metaPixelId: '',
      payment: {
        provider: 'paymob',
        apiKey: '',
        publicKey: '',
        integrationId: '',
        iframeId: '',
        hmacSecret: '',
      },
      admin: { passwordHash: null },
      notifications: {
        emailTo: '', smtpHost: '', smtpPort: 587, smtpSecure: false, smtpStarttls: true,
        smtpUser: '', smtpPass: '', smtpFrom: '', webhookUrl: '', webhookSecret: '',
      },
      sessionSecret: crypto.randomBytes(32).toString('hex'),
    },
    categories: CATEGORIES,
    products: PRODUCTS.map((p, i) => ({
      id: `p_${i + 1}`,
      ...p,
      active: true,
      placeholder: true,
      createdAt: new Date(Date.now() - i * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    orders: [],
    discounts: [],
    subscribers: [],
    reviews: [],
    counters: { order: 0 },
    shipping: GOVERNORATES,
  };
}
