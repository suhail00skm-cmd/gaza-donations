import { useState } from 'react'
import { pick, t } from '../lib/i18n'
import { copyText, safeUrl, readableOn } from '../lib/utils'
import { trackMethod } from '../lib/track'
import { useToast } from './Toast'
import { Copy, Check, External, Alert, methodIcons, Heart } from './Icons'

function CopyRow({ label, value, copyable, lang, onCopied }) {
  const [done, setDone] = useState(false)
  const toast = useToast()
  async function handle() {
    const ok = await copyText(value)
    if (ok) {
      setDone(true)
      setTimeout(() => setDone(false), 1800)
      toast(t(lang, 'copied_toast', { x: label }))
      onCopied?.()
    } else {
      toast(t(lang, 'copy_failed'), 'error')
    }
  }
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-slate-50 p-2 ps-3.5 ring-1 ring-slate-100">
      <div className="min-w-0 flex-1 py-1">
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className="ltr-value mt-0.5 break-all text-start font-semibold tracking-wide text-slate-900 select-all" dir={/[؀-ۿ]/.test(value) ? 'rtl' : 'ltr'}>
          {value}
        </div>
      </div>
      {copyable && (
        <button type="button" onClick={handle}
          aria-label={`${t(lang, 'copy')} ${label}`}
          className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition active:scale-95 ${done ? 'bg-brand text-white' : 'bg-white text-brand-700 ring-1 ring-slate-200 hover:ring-brand-200'}`}>
          {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {done ? t(lang, 'copied') : t(lang, 'copy')}
        </button>
      )}
    </div>
  )
}

export default function DonationCard({ method, lang, index = 0, preview = false }) {
  const Icon = methodIcons[method.icon] || Heart
  const accent = method.accent || '#059669'
  const href = method.action_url ? safeUrl(method.action_url) : null
  const label = pick(method.action_label, lang)
  const fields = Array.isArray(method.fields) ? method.fields.filter((f) => f && f.value) : []

  return (
    <article className="card fade-up flex flex-col p-5 sm:p-6" style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}>
      <header className="flex items-center gap-3.5">
        <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl"
          style={{ background: method.logo_url ? '#fff' : `${accent}14`, color: accent, boxShadow: method.logo_url ? 'inset 0 0 0 1px #e2e8f0' : 'none' }}>
          {method.logo_url
            ? <img src={method.logo_url} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain p-2" />
            : <Icon className="h-7 w-7" />}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-bold leading-tight text-slate-900">{pick(method.name, lang)}</h3>
          {method.kind === 'crypto' && method.network && (
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              {t(lang, 'network')}: <span className="ltr-value">{method.network}</span>
            </span>
          )}
        </div>
      </header>

      {pick(method.description, lang) && (
        <p className="mt-3.5 text-[15px] leading-7 text-slate-600">{pick(method.description, lang)}</p>
      )}

      {fields.length > 0 && (
        <div className="mt-4 space-y-2.5">
          {fields.map((f, i) => (
            <CopyRow key={i} label={pick(f.label, lang)} value={String(f.value)} copyable={f.copyable !== false}
              lang={lang} onCopied={() => !preview && trackMethod('copy', method.id)} />
          ))}
        </div>
      )}

      {method.kind === 'crypto' && method.network && (
        <p className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900">
          <Alert className="mt-0.5 h-4 w-4 shrink-0" />
          {t(lang, 'network_warning')}
        </p>
      )}

      {href && label && (
        <a href={href} target="_blank" rel="noopener noreferrer"
          onClick={() => !preview && trackMethod('click', method.id)}
          className="btn mt-5 w-full shadow-sm hover:brightness-95"
          style={{ background: accent, color: readableOn(accent) }}>
          {label}
          <External className="h-4 w-4 rtl:-scale-x-100" />
          <span className="sr-only">({t(lang, 'opens_new')})</span>
        </a>
      )}
    </article>
  )
}
