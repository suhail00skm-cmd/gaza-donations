// أيقونات خطية مرسومة يدوياً (بدون مكتبات خارجية لسرعة التحميل)
const base = {
  fill: 'none', stroke: 'currentColor', strokeWidth: 1.8,
  strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24'
}
const make = (paths) => function Icon({ className = 'h-5 w-5', ...p }) {
  return <svg {...base} className={className} aria-hidden="true" {...p}>{paths}</svg>
}

export const Copy = make(<><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15" /></>)
export const Check = make(<path d="m5 12.5 4.5 4.5L19 7.5" />)
export const External = make(<><path d="M14 4h6v6" /><path d="M20 4 11 13" /><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4" /></>)
export const Heart = make(<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z" />)
export const Phone = make(<><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></>)
export const Bank = make(<><path d="M3 9.5 12 4l9 5.5" /><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7" /><path d="M3 20h18" /></>)
export const Coin = make(<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 8.5h7M12 8.5v8M9 12c0 .9 1.3 1.6 3 1.6s3-.7 3-1.6" /></>)
export const Chat = make(<><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8z" /><path d="M9.5 9.5c0 2.5 2.5 5 5 5l1-1.5-2-1-1 .8c-.8-.4-1.4-1-1.8-1.8l.8-1-1-2z" /></>)
export const Card = make(<><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3 10h18M7 15h3" /></>)
export const Globe = make(<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.5 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.5-3.5-8.5s1-5.9 3.5-8.5z" /></>)
export const Mail = make(<><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m4 7 8 6 8-6" /></>)
export const Menu = make(<path d="M4 7h16M4 12h16M4 17h16" />)
export const X = make(<path d="M6 6l12 12M18 6 6 18" />)
export const Plus = make(<path d="M12 5v14M5 12h14" />)
export const ChevronDown = make(<path d="m6 9 6 6 6-6" />)
export const ArrowUp = make(<path d="M12 19V5M6 11l6-6 6 6" />)
export const ArrowDown = make(<path d="M12 5v14M6 13l6 6 6-6" />)
export const Eye = make(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>)
export const EyeOff = make(<><path d="M3 3l18 18" /><path d="M10.6 5.6A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.7M6.6 6.6C4 8.3 2.5 12 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.2-1" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>)
export const Trash = make(<><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></>)
export const Edit = make(<><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>)
export const Chart = make(<><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></>)
export const Settings = make(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>)
export const Shield = make(<><path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6z" /><path d="m9 12 2 2 4-4" /></>)
export const Logout = make(<><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 17l-5-5 5-5M5 12h11" /></>)
export const Image = make(<><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="m21 16-5-5-9 9" /></>)
export const Alert = make(<><path d="M12 4 2.5 20h19z" /><path d="M12 10v4.5M12 17.5v.01" /></>)
export const Lock = make(<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>)

export const methodIcons = { phone: Phone, paypal: Card, bank: Bank, coin: Coin, whatsapp: Chat, heart: Heart, globe: Globe, card: Card }
export const methodIconNames = {
  phone: 'محفظة هاتف', paypal: 'بطاقة دفع', bank: 'بنك', coin: 'عملة رقمية',
  whatsapp: 'محادثة', heart: 'قلب', globe: 'رابط', card: 'بطاقة'
}
