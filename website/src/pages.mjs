import { readFileSync } from 'node:fs';
import { CONTACT, LEGAL_UPDATED, STORES } from './config.mjs';
import { badges, img, phone } from './layout.mjs';

// ───────────────────────── Home ─────────────────────────

// The words are read off the pieces themselves.
const PHRASES = [
  ['passports', [480, 800, 1200], [800, 960], 'مش مهم وين، المهم مع مين', 'غلاف جواز سفر', 'يدان تحملان غلافَي جواز سفر لزوجين كُتب عليهما: مش مهم وين، المهم مع مين'],
  ['enamel', [480, 800, 1200], [800, 800], 'الإنسان يشبه ما يحب', 'كوب ستانلس ستيل', 'كوب ستانلس ستيل أبيض كُتب عليه: الإنسان يشبه ما يحب، مع رسمة سيارة جيب'],
  ['enamel-hands', [480, 800, 1200], [800, 840], 'اللهم استخدمنا ولا تستبدلنا', 'كوب ستانلس ستيل', 'يدان تحملان كوب ستانلس ستيل برسمة غابة كُتب عليه: اللهم استخدمنا ولا تستبدلنا'],
  ['bottle', [480, 800, 1200], [800, 984], 'بالرفيق لا بالطريق', 'قنينة حرارية', 'قنينة حرارية خضراء كُتب عليها: بالرفيق لا بالطريق، مع رسمة زوجين'],
  ['cork-mug', [480, 800, 1200], [800, 960], 'حتى كأنّ شيئًا لو أصابك أصابني', 'كوب بقاعدة فلّين', 'يدان تحملان كوبًا أبيض بقاعدة فلّين كُتب عليه: حتى كأن شيئًا لو أصابك أصابني'],
  ['tote', [480, 800, 1200], [800, 960], 'إلهي هب لي كمال الانقطاع إليك', 'حقيبة قماش', 'حقيبة قماش بلون بيج كُتب عليها: إلهي هب لي كمال الانقطاع إليك'],
];

const GIFTS = [
  ['spiral', [480, 800], [800, 996], 'دفاتر سلك', 'دفتر سلك رمادي بخط عربي داخل إطار مزخرف'],
  ['mugs', [480, 800, 1200], [800, 984], 'أكواب سيراميك', 'كوبان من السيراميك أحدهما فوق الآخر، برسومات لحقل أخضر وعبارة بخط عربي'],
  ['keychain', [400], [400, 448], 'علّاقات مفاتيح', 'علّاقتا مفاتيح برسومات وعبارات عربية'],
  ['coaster', [400], [400, 462], 'كوسترات خشبية', 'كوستر على حامل برسمة امرأة تسقي الزهور وحولها أطفال، كُتب عليه: لكل عمل نبات'],
  ['steel-bottle', [390], [390, 499], 'قناني حرارية', 'قنينة بيضاء كُتب عليها: أنت الجماعة ولو كنت وحدك'],
  ['kids-bottles', [400, 800], [800, 800], 'قناني للأطفال', 'قنينتا أطفال برسومات ملوّنة'],
  ['kids-case', [430], [430, 573], 'مقالم للأطفال', 'مقلمة أطفال وردية على شكل حقيبة سفر برسمة حوت'],
  ['bookmark', [400, 800], [800, 800], 'فواصل كتب معدنية', 'فاصل كتب معدني بألوان الغروب مع شرّابة زرقاء'],
  ['pouch', [480, 800], [800, 840], 'مقالم قماشية', 'مقلمة قماشية بيضاء برسمة فتاة على ذيل حوت'],
];

// "A trace of light": the shop's slogan as one golden line. It comes from the words, passes the pieces and the app, and ends in the heart of the logo.
const TRACE = `<svg class="trace" viewBox="0 0 100 106" aria-hidden="true"><defs><linearGradient id="light" gradientUnits="userSpaceOnUse" x1="104" y1="56" x2="10" y2="84"><stop offset="0" stop-color="#d4a54b" stop-opacity="0"/><stop offset=".14" stop-color="#d4a54b"/><stop offset=".62" stop-color="#e6c885"/><stop offset="1" stop-color="#d4a54b"/></linearGradient></defs><path pathLength="1" d="M104 57C97 63 87 65 76 62 58 57 43 68 33 82 25 93 11 100 5 89 1 81 3 72 5 63 8 52 4 43 6 32 8 20 14 11 20 14 26 17 21 24 15 21 9 18 12 8.8 18.9 6.9"/><g transform="translate(19.6 4.6) rotate(16)"><path class="heart" d="M0 2.4C-3.2.1-3.4-2.7-1.5-2.9-.6-3 0-2.2 0-1.5 0-2.2.6-3 1.5-2.9 3.4-2.7 3.2.1 0 2.4z"/></g></svg>`;

const home = `
<section class="hero">
  <div class="wrap hero-in">
    <div class="hero-text">
      <h1 id="start">هدايا تحمل <span class="traced">كلماتك<svg viewBox="0 0 220 22" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M217 9C176 3 126 2 84 6 54 9 26 13 3 19"/></svg></span></h1>
      <p class="lead">أكواب ودفاتر وحقائب مطبوعة برسومات وخط عربي، أو قطعة بتصميم خاص نصنعها من صورتك أو فكرتك. تصفّحها واطلبها من تطبيق طَيف.</p>
      ${badges('hero')}
      <p class="note">التطبيق مجاني، وتتصفّحه بدون تسجيل. <a href="/contact.html#ios">لا يظهر لك في App Store؟</a></p>
    </div>
    <div class="stage">
      ${TRACE}
      ${img('notebook-lutf', [480, 800, 1200], [800, 1200], 'دفتر من طَيف بورود برتقالية كُتب عليه: وليغلبنّ لطفه خوفي', { sizes: '(max-width: 900px) 40vw, 260px', eager: true, cls: 'st-a' })}
      ${img('passports', [480, 800, 1200], [800, 960], 'غلافا جواز سفر من طَيف لزوجين', { sizes: '(max-width: 900px) 38vw, 240px', eager: true, cls: 'st-b' })}
      ${phone('screen-home', 'الشاشة الرئيسية في تطبيق طَيف', { eager: true, sizes: '(max-width: 900px) 52vw, 290px' })}
      ${img('enamel-hands', [480, 800, 1200], [800, 840], 'يدان تحملان كوبًا من طَيف كُتب عليه: اللهم استخدمنا ولا تستبدلنا', { sizes: '(max-width: 900px) 34vw, 210px', eager: true, cls: 'st-c' })}
    </div>
  </div>
</section>

<section class="say" id="phrases" aria-labelledby="say-h">
  <div class="wrap"><div class="card say-in">
    <div class="say-text">
      <h2 id="say-h">لكل شخص جملة تشبهه</h2>
      <p>اختر جملة لترى القطعة التي تحملها.</p>
      <div class="say-list" role="tablist" aria-label="جُمل على قطع طَيف" aria-orientation="vertical">
        ${PHRASES.map(([id, , , text], i) => `<button role="tab" type="button" id="t-${id}" aria-controls="p-${id}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ''}><span>${text}</span></button>`).join('\n        ')}
      </div>
    </div>
    <div class="say-stage">
      ${PHRASES.map(([id, widths, size, , kind, alt], i) => `<div class="say-card${i ? '' : ' on'}" role="tabpanel" id="p-${id}" aria-labelledby="t-${id}">${img(id, widths, size, alt, { sizes: '(max-width: 900px) 92vw, 560px' })}<span class="tag">${kind}</span></div>`).join('\n      ')}
    </div>
  </div></div>
</section>

<section class="gifts" id="gifts" aria-labelledby="gifts-h">
  <div class="wrap">
    <div class="head">
      <h2 id="gifts-h">قطع تُستعمل كل يوم</h2>
      <p>في التطبيق أكثر من 150 قطعة موزّعة على 13 قسمًا، من كوب القهوة إلى غلاف جواز السفر. هذه بعضها.</p>
    </div>
    <ul class="mosaic">
      ${GIFTS.map(([id, widths, size, label, alt]) => `<li class="m-${id}">${img(id, widths, size, alt, { sizes: `(max-width: 760px) ${/spiral|bookmark/.test(id) ? '92vw, 40vw' : '46vw, 20vw'}` })}<span class="tag">${label}</span></li>`).join('\n      ')}
    </ul>
    <p class="after"><a class="btn" href="/download.html" data-store-link>شاهد كل القطع في التطبيق</a></p>
  </div>
</section>

<section class="custom" id="custom" aria-labelledby="custom-h">
  <div class="wrap"><div class="card custom-in">
    <div class="custom-text">
      <h2 id="custom-h">عندك صورة أو فكرة؟ نصنع منها هدية</h2>
      <ol class="steps">
        <li><h3>أرسل طلبك</h3><p>افتح طلب التصميم الخاص في التطبيق، اختر نوع القطعة، وأرفق ما يصل إلى 5 صور مع ملاحظاتك.</p></li>
        <li><h3>نتواصل معك</h3><p>نتفق معًا على الاسم والجملة والألوان وكل التفاصيل.</p></li>
        <li><h3>استلم هديتك</h3><p>تستلمها من جت بدون رسوم، أو نوصلها إلى بيتك.</p></li>
      </ol>
      <a class="btn" href="/download.html" data-store-link>اطلب تصميمك من التطبيق</a>
    </div>
    <div class="prints">
      <figure>${img('custom-name', [430], [430, 550], 'دفتر بنفسجي كُتب عليه اسم إسراء بخط عربي', { sizes: '(max-width: 760px) 60vw, 300px' })}<figcaption>اسم على دفتر</figcaption></figure>
      <figure>${img('custom-photo', [470], [470, 584], 'دفتر عليه رسمة فتاة بحجاب وردي مع ثلاث قطط', { sizes: '(max-width: 760px) 60vw, 300px' })}<figcaption>رسمة مستوحاة من صورة</figcaption></figure>
      <figure>${img('custom-grad', [390], [390, 498], 'دفتر عليه رسمة خرّيجة تحمل كتبًا أمام قبة الصخرة', { sizes: '(max-width: 760px) 60vw, 300px' })}<figcaption>هدية تخرّج</figcaption></figure>
    </div>
  </div></div>
</section>

<section class="app" id="app" aria-labelledby="app-h">
  <div class="wrap"><div class="card app-in">
    <div class="head">
      <h2 id="app-h">من التصفّح إلى الاستلام</h2>
      <p>شاشات حقيقية من تطبيق طَيف.</p>
    </div>
    <div class="screens-scroll" role="region" aria-label="شاشات التطبيق" tabindex="0"><ul class="screens">
      <li>${phone('screen-store', 'شاشة المتجر في التطبيق تعرض الأقسام')}<h3>تصفّح بحرّية</h3><p>كل الأقسام مفتوحة أمامك بدون حساب. تسجّل برقم هاتفك عند الطلب فقط.</p></li>
      <li>${phone('screen-mugs', 'شاشة قسم أكواب السيراميك في التطبيق مع الأسعار')}<h3>السعر واضح من البداية</h3><p>ترى سعر كل قطعة وتوفّرها قبل أن تضيفها، وتدفع نقدًا عند الاستلام.</p></li>
      <li>${phone('screen-design', 'شاشة صمّم منتجك في التطبيق')}<h3>اطلب وتابع</h3><p>أرسل صورك لتصميم خاص، وتابع حالة طلبك مع إشعار عند كل تحديث.</p></li>
    </ul></div>
  </div></div>
</section>

<section class="about" aria-labelledby="about-h">
  <div class="wrap">
    <img class="about-mark" src="/img/mark-teal.webp" width="480" height="514" alt="طَيف، أثر من نور" loading="lazy">
    <h2 id="about-h">طَيف حكاية تُنسَج بين اللون والحرف</h2>
    <p>مشروع فلسطيني من جت، متخصّص في الهدايا المطبوعة بتصاميم عربية أصيلة. لسنا مجرّد صُنّاع أشياء، بل نترجم ما نرى بالروح ليظلّ لكل قطعة طيفها الخاص من النور والجمال.</p>
    <p><a class="link" href="${CONTACT.instagram}" target="_blank" rel="noopener">تابع جديدنا على إنستغرام</a></p>
  </div>
</section>

${finale('final')}
`;

function finale(place) {
  return `<section class="finale" aria-labelledby="fin-h">
  <div class="wrap"><div class="card finale-in">
    <img class="finale-mark" src="/img/mark-white.webp" width="640" height="685" alt="طَيف، أثر من نور" loading="lazy">
    <div>
      <h2 id="fin-h">هديتك القادمة في التطبيق</h2>
      ${badges(place)}
      ${qr()}
    </div>
  </div></div>
</section>`;
}

function qr() {
  return `<div class="qr">
        <figure><img src="/img/qr-ios.svg" width="132" height="132" alt="رمز QR لصفحة طَيف في App Store" loading="lazy"><figcaption>آيفون</figcaption></figure>
        <figure><img src="/img/qr-android.svg" width="132" height="132" alt="رمز QR لصفحة طَيف في Google Play" loading="lazy"><figcaption>أندرويد</figcaption></figure>
        <p>وجّه كاميرا هاتفك إلى الرمز لتفتح صفحة التحميل.</p>
      </div>`;
}

// ───────────────────────── Download ─────────────────────────

const download = `
<section class="get">
  <div class="wrap get-in">
    <div>
      <h1 id="start">حمّل تطبيق طَيف</h1>
      <p class="lead">التطبيق مجاني على آيفون وأندرويد. تصفّح القطع فورًا، وسجّل برقم هاتفك عندما تريد أن تطلب.</p>
      ${badges('download')}
      ${qr()}
      <dl class="facts">
        <div><dt>آيفون</dt><dd>يعمل على iOS ${STORES.iosMin} أو أحدث. متوفّر حاليًا في App Store لمنطقة إسرائيل فقط.</dd></div>
        <div><dt>أندرويد</dt><dd>متوفّر في Google Play.</dd></div>
      </dl>
      <p class="note"><a href="/contact.html#ios">لا يظهر لك التطبيق؟ اقرأ ما يمكنك فعله.</a></p>
    </div>
    <div class="get-phones">
      ${phone('screen-product', 'صفحة قنينة حرارية كُتب عليها: بالرفيق لا بالطريق، في التطبيق مع السعر وزر الإضافة للسلة', { eager: true })}
      ${phone('screen-store', 'شاشة المتجر في التطبيق', { eager: true })}
    </div>
  </div>
</section>`;

// ───────────────────────── Contact ─────────────────────────

const FAQ = [
  ['هل أحتاج إلى حساب؟', 'لا تحتاج إلى حساب للتصفّح أو لإضافة القطع إلى السلة. تسجّل برقم هاتفك عند إرسال الطلب فقط.'],
  ['كيف أطلب تصميمًا خاصًا؟', 'افتح طلب التصميم الخاص في التطبيق، اختر نوع القطعة، وأرفق ما يصل إلى 5 صور مع ملاحظاتك. نتواصل معك بعدها لنتفق على التفاصيل.'],
  ['كيف أدفع؟', 'نقدًا عند الاستلام.'],
  ['كيف أستلم طلبي؟', 'تستلمه بنفسك من جت بدون رسوم، أو تختار التوصيل إلى عنوانك. تظهر رسوم التوصيل في التطبيق قبل تأكيد الطلب.'],
  ['وصلتني قطعة فيها عيب، ماذا أفعل؟', 'تواصل معنا خلال 48 ساعة من الاستلام ونستبدلها مجانًا. تجد تفاصيل الاستبدال والإلغاء، بما فيها ما يخصّ القطع المصنوعة بتصميم خاص، في <a href="/terms.html">الشروط والأحكام</a>.'],
  ['لا أجد التطبيق في App Store', 'نسخة آيفون متوفّرة حاليًا في App Store لمنطقة إسرائيل فقط، فلا تظهر إذا كان حساب Apple لديك مسجّلًا في منطقة أخرى. راسلنا على واتساب ونساعدك في الطلب.', 'ios'],
  ['كيف أحذف حسابي؟', 'من داخل التطبيق: حسابي، ثم الإعدادات، ثم حذف الحساب. ويمكنك أن تطلب الحذف منا مباشرة.', 'delete'],
];

const contact = `
<section class="contact">
  <div class="wrap">
    <h1 id="start">تواصل معنا</h1>
    <p class="lead">للسؤال عن قطعة أو طلب أو تصميم خاص.</p>
    <ul class="ways">
      <li><a href="${CONTACT.whatsapp}" target="_blank" rel="noopener"><span>واتساب</span><strong dir="ltr">${CONTACT.phoneText}</strong></a></li>
      <li><a href="tel:${CONTACT.phone}"><span>اتصال</span><strong dir="ltr">${CONTACT.phoneText}</strong></a></li>
      <li><a href="mailto:${CONTACT.email}"><span>بريد إلكتروني</span><strong dir="ltr">${CONTACT.email}</strong></a></li>
      <li><a href="${CONTACT.instagram}" target="_blank" rel="noopener"><span>إنستغرام</span><strong dir="ltr">@taif.made</strong></a></li>
    </ul>
  </div>
</section>
<section class="faq" aria-labelledby="faq-h">
  <div class="wrap faq-in">
    <h2 id="faq-h">أسئلة متكرّرة</h2>
    <div>${FAQ.map(([q, a, id]) => `<details${id ? ` id="${id}"` : ''}><summary>${q}</summary><p>${a}</p></details>`).join('\n    ')}</div>
  </div>
</section>
${finale('contact')}`;

// ───────────────────────── Legal ─────────────────────────
// The wording is kept exactly as published; only the markup is added.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const link = (s) => esc(s)
  .replaceAll(CONTACT.email, `<a href="mailto:${CONTACT.email}" dir="ltr">${CONTACT.email}</a>`)
  .replaceAll(CONTACT.phone, `<a href="tel:${CONTACT.phone}" dir="ltr">${CONTACT.phone}</a>`)
  .replaceAll('@taif.made', `<a href="${CONTACT.instagram}" target="_blank" rel="noopener" dir="ltr">@taif.made</a>`);

export function legalHtml(text) {
  const out = [];
  let list = false; let sub = false;
  const close = () => { if (sub) out.push('</ul></li>'); else if (list) out.push('</li>'); if (list) out.push('</ul>'); list = sub = false; };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    if (!line) continue;
    if (/^\d+\. /.test(line)) { close(); out.push(`<h2>${link(line)}</h2>`); } else if (line.startsWith('• ')) {
      if (!list) { out.push('<ul>'); list = true; } else out.push(sub ? '</ul></li>' : '</li>');
      sub = false; out.push(`<li>${link(line.slice(2))}`);
    } else if (line.startsWith('  - ')) {
      if (!sub) { out.push('<ul>'); sub = true; }
      out.push(`<li>${link(line.slice(4))}</li>`);
    } else { close(); out.push(`<p>${link(line)}</p>`); }
  }
  close();
  return out.join('\n');
}

const legalText = (name, lang) => readFileSync(new URL(`./legal/${name}.${lang}.txt`, import.meta.url), 'utf8');
const LANGUAGES = {
  ar: { name: 'العربية', updated: 'آخر تحديث', on: '' },
  he: { name: 'עברית', updated: 'עודכן לאחרונה', on: ' lang="he"' },
  en: { name: 'English', updated: 'Last updated', on: ' lang="en"', dir: ' dir="ltr"' },
};
const legal = (name, titles) => `
<article class="legal">
  <div class="wrap legal-in">
    <div class="lang" id="start" role="group" aria-label="اللغة">${Object.keys(titles).map((l, i) => `<button type="button" data-lang="${l}" aria-pressed="${!i}"${LANGUAGES[l].on}>${LANGUAGES[l].name}</button>`).join('')}</div>
    ${Object.entries(titles).map(([l, title]) => `<section id="${l}" data-doc="${l}"${LANGUAGES[l].on}${LANGUAGES[l].dir || ''}><h1>${title}</h1><p class="note">${LANGUAGES[l].updated}: ${LEGAL_UPDATED[name][l]}</p>${legalHtml(legalText(name, l))}</section>`).join('\n    ')}
    <div class="legal-get"><p>تطبيق طَيف مجاني على آيفون وأندرويد.</p>${badges('legal')}</div>
  </div>
</article>`;

const notFound = `
<section class="lost">
  <div class="wrap">
    <h1 id="start">هذه الصفحة غير موجودة</h1>
    <p class="lead">ربما تغيّر الرابط. يمكنك العودة إلى الصفحة الرئيسية أو تحميل التطبيق.</p>
    ${badges('lost')}
    <p><a class="link" href="/">الصفحة الرئيسية</a></p>
  </div>
</section>`;

export const pages = [
  { id: 'home', file: 'index.html', path: '/', app: true, title: 'طَيف | هدايا مطبوعة وتصاميم خاصة بخط عربي', description: 'أكواب ودفاتر وحقائب وأغلفة جوازات سفر مطبوعة برسومات وخط عربي، وتصميم خاص من صورتك أو فكرتك. حمّل تطبيق طَيف من App Store أو Google Play.', body: home },
  { id: 'download', file: 'download.html', path: '/download.html', app: true, title: 'حمّل تطبيق طَيف لآيفون وأندرويد', description: 'روابط تحميل تطبيق طَيف الرسمية من App Store وGoogle Play. تصفّح الهدايا بدون تسجيل واطلب تصميمك الخاص من صورك.', body: download },
  { id: 'contact', file: 'contact.html', path: '/contact.html', faq: FAQ, title: 'تواصل مع طَيف | واتساب وأسئلة متكرّرة', description: 'تواصل مع طَيف عبر واتساب أو الهاتف أو البريد أو إنستغرام، واقرأ إجابات عن الطلب والدفع والاستلام والتصميم الخاص.', body: contact },
  { id: 'privacy', file: 'privacy.html', path: '/privacy.html', title: 'سياسة الخصوصية | طَيف', description: 'سياسة الخصوصية لتطبيق طَيف: ما المعلومات التي نجمعها، وكيف نستخدمها، وكيف تحذف حسابك.', body: legal('privacy', { ar: 'سياسة الخصوصية', en: 'Privacy Policy' }) },
  { id: 'terms', file: 'terms.html', path: '/terms.html', title: 'الشروط والأحكام | طَيف', description: 'شروط استخدام تطبيق طَيف: الطلب، المنتجات المخصّصة، التوصيل، الدفع والإلغاء.', body: legal('terms', { ar: 'الشروط والأحكام', en: 'Terms and Conditions' }) },
  { id: 'accessibility', file: 'accessibility.html', path: '/accessibility.html', title: 'بيان إتاحة الوصول | طَيف', description: 'ما لاءمناه في موقع طَيف للأشخاص ذوي الإعاقة، وكيف تخبرنا إذا واجهتك مشكلة. הצהרת הנגישות של האתר.', body: legal('accessibility', { ar: 'بيان إتاحة الوصول', he: 'הצהרת נגישות', en: 'Accessibility Statement' }) },
  { id: 'lost', file: '404.html', path: '/404.html', noindex: true, title: 'الصفحة غير موجودة | طَيف', description: 'الصفحة غير موجودة.', body: notFound },
];
