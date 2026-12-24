// Every fact the site states about the outside world lives here.
export const SITE = 'https://madebytaif.com'; // canonical public address (owner, 2026-12-23)

export const STORES = {
  // Verified 2026-12-23. The iOS app is published in the Israel storefront only:
  // the same id answers 404 on every other storefront, so the /il/ part is required.
  ios: 'https://apps.apple.com/il/app/id6759470182',
  android: 'https://play.google.com/store/apps/details?id=com.taif.app',
  iosId: '6759470182',
  iosMin: '15.0',
};

export const CONTACT = {
  // As published on the previous site, in the legal pages and in the App Store description.
  phone: '+972526665631',
  phoneText: '052-666-5631',
  whatsapp: 'https://wa.me/972526665631',
  email: 'obayda.inc@gmail.com',
  instagram: 'https://www.instagram.com/taif.made/',
};

export const DEVELOPER = 'https://owtdfly.com';
// What was added to the wording of the first version, word for word. The tests allow these sentences and nothing else.
export const LEGAL_ADDED = {
  privacy: {
    ar: 'الصور والنصوص التي ترسلها إلينا: صور وأفكار التصميم الخاص، وصورة حسابك، والملاحظات التي تضيفها إلى طلبك.',
    en: 'Photos and Text You Send Us: pictures and ideas for a custom design, your profile photo, and notes you add to an order.',
  },
};
export const LEGAL_UPDATED = {
  privacy: { ar: '23 ديسمبر 2026', en: 'December 23, 2026' },
  terms: { ar: '29 يناير 2026', en: 'January 29, 2026' },
  accessibility: { ar: '24 ديسمبر 2026', he: '24 בדצמבר 2026', en: 'December 24, 2026' }, // the day it was checked last
};
