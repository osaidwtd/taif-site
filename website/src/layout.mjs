import { CONTACT, DEVELOPER, SITE, STORES } from './config.mjs';

export const img = (name, widths, [w, h], alt, { sizes = '100vw', eager = false, cls = '' } = {}) =>
  `<img src="/img/${name}-${widths[Math.min(1, widths.length - 1)]}.webp" srcset="${widths.map((x) => `/img/${name}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}" width="${w}" height="${h}" alt="${alt}"${cls && ` class="${cls}"`} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

export const badges = (place) => `<div class="badges">
  <a class="badge badge-ios" href="${STORES.ios}" target="_blank" rel="noopener" data-place="${place}"><img src="/badges/app-store.svg" width="180" height="60" alt="حمّل تطبيق طَيف من App Store"></a>
  <a class="badge badge-android" href="${STORES.android}" target="_blank" rel="noopener" data-place="${place}"><img src="/badges/google-play.png" width="646" height="250" alt="حمّل تطبيق طَيف من Google Play"></a>
</div>`;

export const phone = (name, alt, opts = {}) =>
  `<div class="phone">${img(name, [360, 720], [720, 1600], alt, { sizes: '(max-width: 700px) 62vw, 300px', ...opts })}</div>`;

const NAV = [['/#gifts', 'الهدايا'], ['/#custom', 'تصميم خاص'], ['/#app', 'التطبيق'], ['/contact.html', 'تواصل معنا']];

// The accessibility menu. boot.js keeps the choices, site.css says what each one does.
const TEXT = [['', 'عادي'], ['lg', 'كبير'], ['xl', 'كبير جدًا'], ['xxl', 'مضاعف']];
const COLORS = [['', 'عادية'], ['contrast', 'تباين عالٍ'], ['gray', 'رمادية'], ['invert', 'معكوسة']];
const SWITCHES = [['links', 'إبراز الروابط'], ['headings', 'إبراز العناوين'], ['font', 'خط أوضح'], ['spacing', 'تباعد أكبر للنص'], ['motion', 'إيقاف الحركة'], ['cursor', 'مؤشّر كبير'], ['images', 'إخفاء الصور']];
// Each control lies over its whole line and has its name itself. TalkBack would otherwise stop twice, at the control and at the same words again.
const choice = (name, legend, options) => `<fieldset class="access-one"><legend>${legend}</legend><div>${options.map(([value, label]) => `<label><input type="radio" name="${name}" value="${value}" aria-label="${label}"${value ? '' : ' checked'}><span aria-hidden="true">${label}</span></label>`).join('')}</div></fieldset>`;

const ACCESS_BUTTON = `<button class="access-btn" type="button" aria-haspopup="dialog" aria-label="إتاحة الوصول"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.3" r="2.1"/><path d="M4.2 8.6c2.6.9 5.2 1.3 7.8 1.3s5.2-.4 7.8-1.3M12 9.9v5M12 14.9l-3.3 6.6M12 14.9l3.3 6.6"/></svg></button>`;
const ACCESS_MENU = `<dialog class="access" id="access" aria-labelledby="access-h">
  <div class="access-head"><h2 id="access-h" tabindex="-1">إتاحة الوصول</h2><button class="access-x" type="button" data-access-close aria-label="إغلاق"><i aria-hidden="true"></i></button></div>
  <p>لائم الموقع لراحتك. تُحفظ اختياراتك على هذا الجهاز فقط.</p>
  ${choice('text', 'حجم النص', TEXT)}
  ${choice('colors', 'الألوان', COLORS)}
  <div class="access-more" role="group" aria-label="ملاءمات أخرى">${SWITCHES.map(([name, label]) => `<label class="access-${name}"><span aria-hidden="true">${label}</span><input type="checkbox" role="switch" name="${name}" aria-label="${label}"></label>`).join('')}</div>
  <p><a class="link" href="/accessibility.html">بيان إتاحة الوصول</a></p>
  <p class="access-said" role="status"></p>
  <div class="access-foot"><button class="access-reset" type="button">إعادة الضبط</button><button class="btn btn-small" type="button" data-access-close>تم</button></div>
</dialog>`;

const jsonLd = (page) => ({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'طَيف', alternateName: ['Taif', 'taif.made'], url: `${SITE}/`, logo: `${SITE}/icon-512.png`, slogan: 'أثر من نور', email: CONTACT.email, telephone: CONTACT.phone, sameAs: [CONTACT.instagram] },
    { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'طَيف', url: `${SITE}/`, inLanguage: 'ar', publisher: { '@id': `${SITE}/#org` } },
    ...(page.app ? [['iOS', STORES.ios], ['Android', STORES.android]].map(([os, url]) => ({ '@type': 'MobileApplication', name: 'طَيف', operatingSystem: os, applicationCategory: 'ShoppingApplication', installUrl: url, url, publisher: { '@id': `${SITE}/#org` }, offers: { '@type': 'Offer', price: '0', priceCurrency: 'ILS' } })) : []),
    ...(page.faq ? [{ '@type': 'FAQPage', mainEntity: page.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) }] : []),
  ],
});

export const layout = (page, v) => `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${page.title}</title>
<meta name="description" content="${page.description}">
${page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${page.path}">`}
<meta name="theme-color" content="#fdfcf9">
<meta name="apple-itunes-app" content="app-id=${STORES.iosId}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="طَيف">
<meta property="og:locale" content="ar_AR">
<meta property="og:title" content="${page.title}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${SITE}${page.path}">
<meta property="og:image" content="${SITE}/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="طَيف، هدايا تحمل كلماتك">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon-96.png" type="image/png" sizes="96x96">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/tajawal-bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/tajawal-regular.woff2" as="font" type="font/woff2" crossorigin>
<script src="/boot.js?v=${v['boot.js']}"></script>
<link rel="stylesheet" href="/site.css?v=${v['site.css']}">
<script src="/site.js?v=${v['site.js']}" defer></script>
<script type="application/ld+json">${JSON.stringify(jsonLd(page)).replace(/</g, '\\u003c')}</script>
</head>
<body class="page-${page.id}">
<a class="skip" href="#start">انتقل إلى المحتوى</a>
${ACCESS_BUTTON}
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/" aria-label="طَيف، الصفحة الرئيسية"><img src="/img/word-teal.webp" width="480" height="338" alt="طَيف"></a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav"><span class="menu-label">القائمة</span><i aria-hidden="true"></i></button>
    <nav id="nav" aria-label="القائمة الرئيسية">
      ${NAV.map(([href, label]) => `<a href="${href}"${href === page.path ? ' aria-current="page"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <a class="btn btn-small top-get" href="/download.html" data-store-link>حمّل التطبيق</a>
  </div>
</header>
<main>
${page.body}
</main>
<footer class="foot">
  <div class="wrap foot-in">
    <div class="foot-brand">
      <img src="/img/word-teal.webp" width="480" height="338" alt="طَيف" loading="lazy">
      <p>هدايا مطبوعة برسومات وخط عربي، من جت.</p>
    </div>
    <nav aria-label="الموقع"><h2>الموقع</h2><a href="/#gifts">الهدايا</a><a href="/#custom">تصميم خاص</a><a href="/download.html">تحميل التطبيق</a></nav>
    <nav aria-label="التواصل"><h2>التواصل</h2><a href="${CONTACT.whatsapp}" target="_blank" rel="noopener">واتساب</a><a href="${CONTACT.instagram}" target="_blank" rel="noopener">إنستغرام</a><a href="/contact.html">كل طرق التواصل</a></nav>
    <nav aria-label="قانوني"><h2>قانوني</h2><a href="/privacy.html">سياسة الخصوصية</a><a href="/terms.html">الشروط والأحكام</a><a href="/accessibility.html">إتاحة الوصول</a></nav>
  </div>
  <div class="wrap foot-end"><p>© 2026 طَيف</p><p>تطوير <a href="${DEVELOPER}" target="_blank" rel="noopener" dir="ltr">owtd fly</a></p></div>
</footer>
<aside class="getbar" aria-label="تحميل التطبيق" hidden>
  <img src="/img/logo-96.webp" width="44" height="44" alt="">
  <p><strong>تطبيق طَيف</strong><span>مجاني</span></p>
  <a class="btn btn-small" href="/download.html" data-store-link data-store-label>حمّل</a>
</aside>
${ACCESS_MENU}
</body>
</html>
`;
