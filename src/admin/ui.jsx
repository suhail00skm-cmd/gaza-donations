import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { optimizeImage } from '../lib/utils'
import { Image, Trash } from '../components/Icons'

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      {label && <span className="label">{label}</span>}
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-5 text-slate-500">{hint}</span>}
    </label>
  )
}

export function TextInput({ value, onChange, ltr, ...p }) {
  return <input className="field" dir={ltr ? 'ltr' : undefined} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...p} />
}

export function TextArea({ value, onChange, rows = 3, ...p }) {
  return <textarea className="field leading-7" rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...p} />
}

// حقل ثنائي اللغة: عربي + إنجليزي
export function BiField({ label, value, onChange, textarea, rows }) {
  const v = value && typeof value === 'object' ? value : { ar: value || '', en: '' }
  const C = textarea ? TextArea : TextInput
  return (
    <div className="rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-100">
      <div className="mb-2 text-sm font-semibold text-slate-700">{label}</div>
      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <span className="mt-3 w-7 shrink-0 text-center text-xs font-bold text-slate-400">ع</span>
          <C value={v.ar} rows={rows} onChange={(x) => onChange({ ...v, ar: x })} />
        </div>
        <div className="flex items-start gap-2">
          <span className="mt-3 w-7 shrink-0 text-center text-xs font-bold text-slate-400">EN</span>
          <C value={v.en} rows={rows} dir="ltr" onChange={(x) => onChange({ ...v, en: x })} />
        </div>
      </div>
    </div>
  )
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-1 text-start disabled:opacity-50">
      <span className="text-[15px] font-medium text-slate-700">{label}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-brand' : 'bg-slate-300'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'start-6' : 'start-1'}`} />
      </span>
    </button>
  )
}

export function Panel({ title, children, actions }) {
  return (
    <section className="card p-4 sm:p-6">
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-bold text-slate-900">{title}</h2>}
          {actions}
        </div>
      )}
      <div className="space-y-4">{children}</div>
    </section>
  )
}

export function Notice({ type = 'info', children }) {
  const cls = {
    info: 'bg-sky-50 text-sky-900 ring-sky-100',
    warn: 'bg-amber-50 text-amber-900 ring-amber-200',
    error: 'bg-rose-50 text-rose-900 ring-rose-200',
    ok: 'bg-emerald-50 text-emerald-900 ring-emerald-200'
  }[type]
  return <div className={`rounded-xl p-3.5 text-sm leading-6 ring-1 ${cls}`}>{children}</div>
}

// رفع صورة إلى Supabase Storage (مع ضغطها تلقائياً)
export function ImageUpload({ value, onChange, folder = 'misc', label = 'صورة', maxSize = 1600 }) {
  const ref = useRef()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function upload(file) {
    if (!file) return
    setErr('')
    if (file.size > 3 * 1024 * 1024 && !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setErr('حجم الملف أكبر من 3 ميغابايت.')
      return
    }
    setBusy(true)
    try {
      const f = await optimizeImage(file, maxSize)
      const ext = (f.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '')
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
      const { error } = await supabase.storage.from('media').upload(path, f, { cacheControl: '31536000', upsert: false, contentType: f.type })
      if (error) throw error
      const { data } = supabase.storage.from('media').getPublicUrl(path)
      onChange(data.publicUrl)
    } catch (e) {
      setErr('تعذّر رفع الصورة: ' + (e.message || 'خطأ غير معروف'))
    } finally {
      setBusy(false)
      if (ref.current) ref.current.value = ''
    }
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200">
          {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <Image className="h-6 w-6 text-slate-400" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-soft min-h-11 px-4 text-sm" disabled={busy} onClick={() => ref.current?.click()}>
            {busy ? 'جارٍ الرفع…' : value ? 'تغيير' : 'رفع صورة'}
          </button>
          {value && (
            <button type="button" className="btn-danger min-h-11 px-3 text-sm" onClick={() => onChange('')} aria-label="إزالة">
              <Trash className="h-4 w-4" />إزالة
            </button>
          )}
        </div>
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      {err && <p className="mt-2 text-sm text-rose-700">{err}</p>}
    </div>
  )
}

export function friendlyError(e) {
  const m = (e && (e.message || e.error_description || String(e))) || ''
  if (m.includes('crypto_network_required')) return 'لا يمكن إظهار طريقة العملات الرقمية قبل كتابة اسم الشبكة وتأكيدها.'
  if (m.includes('Invalid login credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
  if (m.includes('Email not confirmed')) return 'لم يتم تأكيد البريد الإلكتروني بعد.'
  if (m.includes('row-level security') || m.includes('permission denied') || m.includes('forbidden')) return 'ليست لديك صلاحية لهذه العملية.'
  if (m.includes('owner_already_exists')) return 'تم إعداد المالك مسبقاً، ولا يمكن إضافة مدير آخر.'
  if (m.includes('check constraint') && m.includes('action_url')) return 'رابط التبرع يجب أن يبدأ بـ https://'
  if (m.includes('check constraint') && m.includes('accent')) return 'اللون يجب أن يكون بصيغة مثل #059669'
  if (m.includes('Password should be')) return 'كلمة المرور قصيرة أو ضعيفة. استخدم 10 أحرف على الأقل.'
  if (m.includes('rate limit') || m.includes('security purposes')) return 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.'
  if (m.includes('Invalid TOTP') || m.includes('invalid') && m.includes('code')) return 'الرمز غير صحيح أو انتهت صلاحيته.'
  if (m.includes('Failed to fetch')) return 'تعذّر الاتصال بالخادم. تحقق من الإنترنت.'
  return m || 'حدث خطأ غير متوقع.'
}
