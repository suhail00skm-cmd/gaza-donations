import { useEffect, useState } from 'react'
import { useSiteData, applyTheme } from '../lib/site'
import { pick, t } from '../lib/i18n'
import { trackVisit } from '../lib/track'
import DonationCard from '../components/DonationCard'
import { Heart, Menu, X, Globe, Chat, Mail, ChevronDown, Copy, Check, Alert } from '../components/Icons'
import { copyText, safeUrl } from '../lib/utils'
import { useToast } from '../components/Toast'

function useLang(settings) {
  const enabled = settings?.enabled_langs?.length ? settings.enabled_langs : ['ar', 'en']
  const [lang, setLangState] = useState(() => {
    try { return localStorage.getItem('lang') || null } catch { return null }
  })
  const fallback = settings?.default_lang || 'ar'
  const active = lang && enabled.includes(lang) ? lang : (enabled.includes(fallback) ? fallback : enabled[0])
  useEffect(() => {
    document.documentElement.lang = active
    document.documentElement.dir = active === 'ar' ? 'rtl' : 'ltr'
  }, [active])
  const setLang = (l) => {
    setLangState(l)
    try { localStorage.setItem('lang', l) } catch { /* ignore */ }
  }
  return [active, setLang, enabled]
}

function HeroArt() {
  // رسم تجريدي أصلي: غصن زيتون وشمس دافئة
  return (
    <svg viewBox="0 0 400 320" className="h-full w-full" role="img" aria-label="">
      <defs>
        <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand)" stopOpacity=".16" />
          <stop offset="1" stopColor="var(--brand)" stopOpacity=".04" />
        </linearGradient>
      </defs>
      <rect width="400" height="320" rx="32" fill="url(#hg)" />
      <circle cx="285" cy="105" r="52" fill="#fbbf24" fillOpacity=".22" />
      <circle cx="285" cy="105" r="30" fill="#f59e0b" fillOpacity=".28" />
      <path d="M40 250 C 120 220, 220 170, 360 80" stroke="var(--brand)" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".75" />
      {[[90, 232, -30], [135, 212, 25], [175, 192, -35], [215, 170, 20], [255, 146, -40], [295, 122, 15], [330, 100, -45]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y - (i % 2 ? -14 : 14)} rx="26" ry="10" transform={`rotate(${r} ${x} ${y - (i % 2 ? -14 : 14)})`}
          fill="var(--brand)" fillOpacity={0.35 + (i % 3) * 0.15} />
      ))}
      {[[150, 230], [240, 186], [318, 136]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="8" fill="#334155" fillOpacity=".55" />
      ))}
      <path d="M0 280 Q 100 262 200 280 T 400 280 V320 H0z" fill="var(--brand)" fillOpacity=".1" />
    </svg>
  )
}

function Header({ settings, lang, setLang, enabled }) {
  const [open, setOpen] = useState(false)
  const links = [['#methods', 'nav_methods'], ['#how', 'nav_how'], ['#faq', 'nav_faq'], ['#contact', 'nav_contact']]
  const other = lang === 'ar' ? 'en' : 'ar'
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <a href="#top" className="flex min-w-0 items-center gap-2.5">
          {settings.logo_url
            ? <img src={settings.logo_url} alt="" className="h-9 w-9 rounded-xl object-contain" />
            : <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><Heart className="h-5 w-5" /></span>}
          <span className="truncate text-[17px] font-bold text-slate-900">{pick(settings.brand_name, lang)}</span>
        </a>
        <nav className="ms-auto hidden items-center gap-1 md:flex">
          {links.map(([h, k]) => (
            <a key={h} href={h} className="rounded-lg px-3 py-2 text-[15px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">{t(lang, k)}</a>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5 md:ms-2">
          {enabled.includes(other) && (
            <button type="button" onClick={() => setLang(other)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50">
              <Globe className="h-4 w-4" />{t(lang, 'switch_lang')}
            </button>
          )}
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t(lang, open ? 'close' : 'menu')}
            className="grid h-10 w-10 place-items-center rounded-xl text-slate-700 ring-1 ring-slate-200 md:hidden">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="fade-up border-t border-slate-100 bg-white px-4 pb-4 pt-2 md:hidden">
          {links.map(([h, k]) => (
            <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3.5 text-base font-medium text-slate-700 active:bg-slate-100">{t(lang, k)}</a>
          ))}
        </nav>
      )}
    </header>
  )
}

function Section({ id, title, subtitle, children }) {
  return (
    <section id={id} className="scroll-mt-20 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 max-w-2xl sm:mb-10">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
          {subtitle && <p className="mt-2.5 text-[15px] leading-7 text-slate-600 sm:text-base">{subtitle}</p>}
        </div>
        {children}
      </div>
    </section>
  )
}

function ContactCopy({ value, lang }) {
  const toast = useToast()
  const [done, setDone] = useState(false)
  return (
    <button type="button" aria-label={t(lang, 'copy')} onClick={async () => {
      if (await copyText(value)) { setDone(true); setTimeout(() => setDone(false), 1600); toast(t(lang, 'copied_toast', { x: value })) }
      else toast(t(lang, 'copy_failed'), 'error')
    }} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:text-brand-700">
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </button>
  )
}

function Skeleton() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-24 sm:px-6">
      <div className="h-10 w-3/4 max-w-lg rounded-xl bg-slate-200" />
      <div className="mt-4 h-5 w-2/3 max-w-md rounded-lg bg-slate-200" />
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-3xl bg-slate-200/70" />)}
      </div>
    </div>
  )
}

export default function Home() {
  const { loading, error, settings, methods, preview, reload } = useSiteData()
  const [lang, setLang, enabled] = useLang(settings)

  useEffect(() => { trackVisit() }, [])
  useEffect(() => {
    if (!settings) return
    applyTheme(settings)
    const title = pick(settings.brand_name, lang)
    const hero = pick(settings.hero_title, lang)
    document.title = title ? `${title} — ${hero}` : hero
    const desc = pick(settings.seo_description, lang)
    if (desc) document.querySelector('meta[name="description"]')?.setAttribute('content', desc)
  }, [settings, lang])

  if (loading) return <Skeleton />
  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="card max-w-sm p-8">
          <Alert className="mx-auto h-8 w-8 text-amber-500" />
          <p className="mt-4 leading-7 text-slate-700">{t(lang, error === 'not_configured' ? 'not_configured' : 'error_load')}</p>
          {error !== 'not_configured' && <button onClick={reload} className="btn-primary mt-5 w-full">{t(lang, 'retry')}</button>}
        </div>
      </div>
    )
  }

  const heroImg = settings.hero_image_url ? safeUrl(settings.hero_image_url) : null
  const waUrl = settings.contact_whatsapp_url ? safeUrl(settings.contact_whatsapp_url) : null
  const steps = Array.isArray(settings.how_steps) ? settings.how_steps : []
  const faq = Array.isArray(settings.faq) ? settings.faq : []
  const year = new Date().getFullYear()

  return (
    <div id="top" className="min-h-dvh">
      {preview && (
        <div className="sticky top-0 z-50 bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-amber-950">{t(lang, 'preview_banner')}</div>
      )}
      <Header settings={settings} lang={lang} setLang={setLang} enabled={enabled} />

      <main>
        {/* القسم الرئيسي */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-32 start-1/2 h-80 w-80 rounded-full bg-brand-100 opacity-60 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:pb-20 lg:pt-20">
            <div className="fade-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3.5 py-1.5 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
                <span className="h-2 w-2 rounded-full bg-brand" />{pick(settings.brand_name, lang)}
              </span>
              <h1 className="mt-5 text-[2rem] font-bold leading-[1.25] tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.2]">
                {pick(settings.hero_title, lang)}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">{pick(settings.hero_subtitle, lang)}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#methods" className="btn-primary min-h-14 px-7 text-base">
                  <Heart className="h-5 w-5" />{pick(settings.cta_label, lang)}
                </a>
                <a href="#how" className="btn-ghost min-h-14 px-7 text-base">{t(lang, 'nav_how')}</a>
              </div>
            </div>
            <div className="fade-up overflow-hidden rounded-[2rem] ring-1 ring-slate-200/70 [animation-delay:120ms]">
              {heroImg
                ? <img src={heroImg} alt="" fetchpriority="high" decoding="async" className="aspect-[5/4] h-full w-full object-cover" />
                : <div className="aspect-[5/4] bg-white"><HeroArt /></div>}
            </div>
          </div>
        </section>

        {/* طرق التبرع */}
        <div className="border-y border-slate-200/60 bg-white">
          <Section id="methods" title={pick(settings.methods_title, lang)} subtitle={pick(settings.methods_subtitle, lang)}>
            {methods.length === 0
              ? <p className="card p-8 text-center text-slate-500">{t(lang, 'no_methods')}</p>
              : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
                  {methods.map((m, i) => <DonationCard key={m.id} method={m} lang={lang} index={i} preview={preview} />)}
                </div>
              )}
            <p className="mt-6 flex items-start gap-2 text-sm leading-6 text-slate-500">
              <Alert className="mt-0.5 h-4 w-4 shrink-0" />{t(lang, 'disclaimer')}
            </p>
          </Section>
        </div>

        {/* كيف تتبرع */}
        {steps.length > 0 && (
          <Section id="how" title={pick(settings.how_title, lang)}>
            <ol className="grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={i} className="card p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand text-lg font-bold text-white">{i + 1}</span>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{pick(s.title, lang)}</h3>
                  <p className="mt-2 text-[15px] leading-7 text-slate-600">{pick(s.text, lang)}</p>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {/* الأسئلة الشائعة */}
        {faq.length > 0 && (
          <div className="bg-white border-y border-slate-200/60">
            <Section id="faq" title={pick(settings.faq_title, lang)}>
              <div className="max-w-3xl space-y-3">
                {faq.map((f, i) => (
                  <details key={i} className="group card overflow-hidden">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-start text-base font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                      {pick(f.q, lang)}
                      <ChevronDown className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
                    </summary>
                    <p className="px-5 pb-5 text-[15px] leading-7 text-slate-600">{pick(f.a, lang)}</p>
                  </details>
                ))}
              </div>
            </Section>
          </div>
        )}

        {/* التواصل */}
        <Section id="contact" title={pick(settings.contact_title, lang)} subtitle={pick(settings.contact_text, lang)}>
          <div className="grid max-w-3xl gap-3 sm:grid-cols-2">
            {settings.contact_whatsapp && (
              <div className="card flex items-center gap-3 p-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#25D366]/10 text-[#128C7E]"><Chat className="h-6 w-6" /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-500">{t(lang, 'whatsapp')}</div>
                  {waUrl
                    ? <a href={waUrl} target="_blank" rel="noopener noreferrer" className="ltr-value block truncate font-semibold text-slate-900 hover:text-brand-700">{settings.contact_whatsapp}</a>
                    : <span className="ltr-value block truncate font-semibold text-slate-900">{settings.contact_whatsapp}</span>}
                </div>
                <ContactCopy value={settings.contact_whatsapp} lang={lang} />
              </div>
            )}
            {settings.contact_email && (
              <div className="card flex items-center gap-3 p-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Mail className="h-6 w-6" /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-500">{t(lang, 'email')}</div>
                  <a href={`mailto:${settings.contact_email}`} className="ltr-value block truncate font-semibold text-slate-900 hover:text-brand-700">{settings.contact_email}</a>
                </div>
                <ContactCopy value={settings.contact_email} lang={lang} />
              </div>
            )}
          </div>
        </Section>
      </main>

      <footer className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><Heart className="h-5 w-5" /></span>
              <span className="text-[17px] font-bold text-slate-900">{pick(settings.brand_name, lang)}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-500">{pick(settings.footer_text, lang)}</p>
          </div>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-slate-600">
            <a href="#methods" className="hover:text-brand-700">{t(lang, 'nav_methods')}</a>
            <a href="#how" className="hover:text-brand-700">{t(lang, 'nav_how')}</a>
            <a href="#faq" className="hover:text-brand-700">{t(lang, 'nav_faq')}</a>
            <a href="#contact" className="hover:text-brand-700">{t(lang, 'nav_contact')}</a>
          </nav>
        </div>
        <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">
          © {year} {pick(settings.brand_name, lang)} — {t(lang, 'rights')}
        </div>
      </footer>
    </div>
  )
}
