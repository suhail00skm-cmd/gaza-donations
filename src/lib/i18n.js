// نصوص الواجهة الثابتة. النصوص القابلة للتعديل موجودة في قاعدة البيانات.
export const ui = {
  ar: {
    nav_methods: 'طرق التبرع', nav_how: 'كيف تتبرع', nav_faq: 'الأسئلة', nav_contact: 'تواصل',
    copy: 'نسخ', copied: 'تم النسخ', copied_toast: 'تم نسخ {x} بنجاح', copy_failed: 'تعذّر النسخ، انسخه يدوياً',
    network: 'الشبكة', network_warning: 'أرسل فقط عبر هذه الشبكة، وإلا قد يضيع المبلغ.',
    switch_lang: 'English', loading: 'جارٍ التحميل…',
    no_methods: 'لا توجد طرق تبرع معروضة حالياً.',
    whatsapp: 'واتساب', email: 'البريد الإلكتروني', rights: 'جميع الحقوق محفوظة',
    disclaimer: 'الضغط على أزرار التبرع يفتح صفحة الجهة أو ينسخ البيانات فقط، ولا يعني أن التبرع قد تم.',
    error_load: 'تعذّر تحميل البيانات. تحقق من اتصالك وحاول مجدداً.',
    retry: 'إعادة المحاولة', preview_banner: 'وضع المعاينة — هذه التغييرات لم تُنشر بعد',
    not_configured: 'الموقع لم يُربط بقاعدة البيانات بعد. أضف متغيرات البيئة في Vercel.',
    menu: 'القائمة', close: 'إغلاق', opens_new: 'يفتح في نافذة جديدة'
  },
  en: {
    nav_methods: 'Donate', nav_how: 'How it works', nav_faq: 'FAQ', nav_contact: 'Contact',
    copy: 'Copy', copied: 'Copied', copied_toast: '{x} copied', copy_failed: 'Could not copy, please copy manually',
    network: 'Network', network_warning: 'Send only on this network, otherwise funds may be lost.',
    switch_lang: 'العربية', loading: 'Loading…',
    no_methods: 'No donation methods are listed right now.',
    whatsapp: 'WhatsApp', email: 'Email', rights: 'All rights reserved',
    disclaimer: 'Donate buttons only open the provider page or copy details; tapping them does not mean a donation was made.',
    error_load: 'Could not load data. Check your connection and try again.',
    retry: 'Retry', preview_banner: 'Preview mode — these changes are not published yet',
    not_configured: 'The site is not connected to the database yet. Add the environment variables in Vercel.',
    menu: 'Menu', close: 'Close', opens_new: 'opens in a new tab'
  }
}

export function t(lang, key, vars) {
  let s = (ui[lang] && ui[lang][key]) || ui.ar[key] || key
  if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k])
  return s
}

// يختار النص حسب اللغة، ويرجع للغة الأخرى إذا كان فارغاً
export function pick(obj, lang) {
  if (obj == null) return ''
  if (typeof obj === 'string') return obj
  return obj[lang] || obj[lang === 'ar' ? 'en' : 'ar'] || ''
}
