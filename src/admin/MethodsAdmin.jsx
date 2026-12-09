import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { pick } from '../lib/i18n'
import { checkIban, checkSwift, isHexColor, safeUrl } from '../lib/utils'
import { useToast } from '../components/Toast'
import DonationCard from '../components/DonationCard'
import { BiField, Field, TextInput, Toggle, Panel, Notice, ImageUpload, friendlyError } from './ui'
import { Plus, Edit, Trash, ArrowUp, ArrowDown, Eye, EyeOff, X, Alert, methodIcons, methodIconNames, Heart } from '../components/Icons'

const KINDS = {
  wallet: 'محفظة هاتف', link: 'رابط تبرع', bank: 'تحويل بنكي', crypto: 'عملات رقمية', contact: 'تواصل', other: 'أخرى'
}

const EMPTY = {
  kind: 'link', icon: 'heart', accent: '#059669', logo_url: '',
  name: { ar: '', en: '' }, description: { ar: '', en: '' }, fields: [],
  action_url: '', action_label: { ar: '', en: '' }, network: '', network_verified: false, is_visible: false
}

// تنبيهات للتحقق من صحة بيانات الحسابات
function fieldWarnings(method) {
  const out = []
  for (const f of method.fields || []) {
    const lbl = `${f.label?.ar || ''} ${f.label?.en || ''}`.toUpperCase()
    if (lbl.includes('IBAN') && f.value) {
      const r = checkIban(f.value)
      if (!r.ok) {
        out.push(r.reason === 'length'
          ? `رقم IBAN يتكون من ${r.actual} خانة، بينما IBAN الفلسطيني يجب أن يكون ${r.expected} خانة. تحقق منه مع البنك.`
          : 'رقم IBAN لا يجتاز التحقق الرياضي الدولي. تحقق منه مع البنك قبل إظهاره.')
      }
    }
    if (lbl.includes('SWIFT') && f.value) {
      const r = checkSwift(f.value)
      if (!r.ok) out.push(r.reason === 'space' ? 'رمز SWIFT يحتوي على مسافة، ورموز SWIFT لا تحتوي على مسافات. تحقق منه مع البنك.' : 'صيغة رمز SWIFT غير صحيحة (8 أو 11 حرفاً/رقماً).')
    }
  }
  return out
}

function Editor({ initial, onClose, onSaved, nextOrder }) {
  const toast = useToast()
  const [m, setM] = useState(() => ({ ...EMPTY, ...initial, logo_url: initial?.logo_url || '', action_url: initial?.action_url || '', network: initial?.network || '' }))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [previewLang, setPreviewLang] = useState('ar')
  const set = (k, v) => setM((x) => ({ ...x, [k]: v }))
  const setField = (i, k, v) => setM((x) => ({ ...x, fields: x.fields.map((f, j) => (j === i ? { ...f, [k]: v } : f)) }))
  const warnings = fieldWarnings(m)
  const isCrypto = m.kind === 'crypto'
  const cryptoReady = !isCrypto || (m.network.trim() && m.network_verified)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  async function save() {
    setErr('')
    if (!m.name.ar.trim() && !m.name.en.trim()) return setErr('اكتب اسم طريقة التبرع.')
    if (m.action_url && !safeUrl(m.action_url)) return setErr('رابط التبرع يجب أن يكون رابطاً كاملاً يبدأ بـ https://')
    if (!isHexColor(m.accent)) return setErr('اللون يجب أن يكون بصيغة مثل #059669')
    if (m.is_visible && !cryptoReady) return setErr('لا يمكن إظهار طريقة العملات الرقمية قبل كتابة اسم الشبكة والتأكيد على أنك تحققت منها.')
    const row = {
      kind: m.kind, icon: m.icon, accent: m.accent, logo_url: m.logo_url || null,
      name: m.name, description: m.description,
      fields: m.fields.filter((f) => String(f.value || '').trim()).map((f) => ({ label: f.label, value: String(f.value).trim(), copyable: f.copyable !== false })),
      action_url: m.action_url.trim() || null, action_label: m.action_label,
      network: isCrypto ? (m.network.trim() || null) : null,
      network_verified: isCrypto ? Boolean(m.network.trim() && m.network_verified) : false,
      is_visible: m.is_visible
    }
    setBusy(true)
    const q = m.id
      ? supabase.from('donation_methods').update(row).eq('id', m.id).select().single()
      : supabase.from('donation_methods').insert({ ...row, sort_order: nextOrder }).select().single()
    const { error } = await q
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    toast('تم الحفظ والنشر')
    onSaved()
  }

  const Icon = methodIcons[m.icon] || Heart

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50" role="dialog" aria-modal="true">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4">
        <button className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-slate-200" onClick={onClose} aria-label="إغلاق"><X /></button>
        <h2 className="flex-1 truncate text-base font-bold">{m.id ? 'تعديل طريقة التبرع' : 'إضافة طريقة تبرع'}</h2>
        <button className="btn-primary min-h-10 px-4 text-sm" onClick={save} disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'حفظ ونشر'}</button>
      </header>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid max-w-5xl gap-4 p-4 pb-16 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            {err && <Notice type="error">{err}</Notice>}
            {warnings.map((w, i) => <Notice key={i} type="warn"><b>تنبيه: </b>{w}</Notice>)}

            <Panel title="المعلومات الأساسية">
              <BiField label="اسم الطريقة" value={m.name} onChange={(v) => set('name', v)} />
              <BiField label="وصف قصير" value={m.description} onChange={(v) => set('description', v)} textarea />
              <div className="grid grid-cols-2 gap-3">
                <Field label="النوع">
                  <select className="field" value={m.kind} onChange={(e) => set('kind', e.target.value)}>
                    {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
                <Field label="الأيقونة">
                  <select className="field" value={m.icon} onChange={(e) => set('icon', e.target.value)}>
                    {Object.entries(methodIconNames).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </Field>
              </div>
              <div className="flex items-end gap-3">
                <Field label="لون البطاقة">
                  <input type="color" value={isHexColor(m.accent) ? m.accent : '#059669'} onChange={(e) => set('accent', e.target.value)}
                    className="h-12 w-16 cursor-pointer rounded-xl border border-slate-200 bg-white p-1" />
                </Field>
                <div className="flex-1"><TextInput ltr value={m.accent} onChange={(v) => set('accent', v)} /></div>
              </div>
              <ImageUpload label="الشعار (اختياري — يظهر بدل الأيقونة)" folder="logos" maxSize={400} value={m.logo_url} onChange={(v) => set('logo_url', v)} />
              {!m.logo_url && (
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: `${m.accent}14`, color: m.accent }}><Icon className="h-4 w-4" /></span>
                  تُعرض هذه الأيقونة حالياً. يمكنك رفع الشعار الرسمي للخدمة.
                </p>
              )}
            </Panel>

            <Panel title="البيانات (أرقام / حسابات)"
              actions={<button className="btn-soft min-h-10 px-3 text-sm" onClick={() => set('fields', [...m.fields, { label: { ar: '', en: '' }, value: '', copyable: true }])}><Plus className="h-4 w-4" />إضافة</button>}>
              {m.fields.length === 0 && <p className="text-sm text-slate-500">لا توجد بيانات. أضف رقماً أو حساباً إن احتجت.</p>}
              {m.fields.map((f, i) => (
                <div key={i} className="space-y-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="العنوان (عربي)"><TextInput value={f.label?.ar} onChange={(v) => setField(i, 'label', { ...f.label, ar: v })} /></Field>
                    <Field label="Label (EN)"><TextInput ltr value={f.label?.en} onChange={(v) => setField(i, 'label', { ...f.label, en: v })} /></Field>
                  </div>
                  <Field label="القيمة (انسخها كما هي بدقة)"><TextInput ltr value={f.value} onChange={(v) => setField(i, 'value', v)} className="field font-mono" /></Field>
                  <div className="flex items-center gap-2">
                    <div className="flex-1"><Toggle label="زر نسخ" checked={f.copyable !== false} onChange={(v) => setField(i, 'copyable', v)} /></div>
                    <button className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-slate-200 disabled:opacity-30" disabled={i === 0} aria-label="أعلى"
                      onClick={() => { const a = [...m.fields]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('fields', a) }}><ArrowUp className="h-4 w-4" /></button>
                    <button className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-700" aria-label="حذف"
                      onClick={() => set('fields', m.fields.filter((_, j) => j !== i))}><Trash className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </Panel>

            {isCrypto && (
              <Panel title="شبكة التحويل (إلزامي)">
                <Notice type="warn">اكتب اسم الشبكة كما يظهر في تطبيق Binance عند الضغط على «إيداع USDT» (مثلاً قد يظهر اسم مثل TRC20 أو غيره). لا تكتب شبكة لست متأكداً منها، لأن الإرسال على شبكة خاطئة قد يضيّع المبلغ.</Notice>
                <Field label="اسم الشبكة"><TextInput ltr value={m.network} onChange={(v) => setM((x) => ({ ...x, network: v, network_verified: false }))} /></Field>
                <Toggle label="تحققتُ من الشبكة من تطبيق Binance" checked={m.network_verified} disabled={!m.network.trim()} onChange={(v) => set('network_verified', v)} />
              </Panel>
            )}

            <Panel title="زر التبرع (اختياري)">
              <Field label="الرابط" hint="يجب أن يبدأ بـ https:// — اتركه فارغاً إن لم يكن هناك رابط.">
                <TextInput ltr type="url" inputMode="url" value={m.action_url} onChange={(v) => set('action_url', v)} placeholder="https://" />
              </Field>
              <BiField label="نص الزر" value={m.action_label} onChange={(v) => set('action_label', v)} />
            </Panel>

            <Panel>
              <Toggle label="إظهار هذه الطريقة للزوار" checked={m.is_visible} disabled={!m.is_visible && !cryptoReady}
                onChange={(v) => set('is_visible', v)} />
              {!cryptoReady && <p className="text-sm text-amber-700">لا يمكن الإظهار قبل كتابة الشبكة وتأكيدها.</p>}
            </Panel>
          </div>

          <div className="lg:sticky lg:top-4 lg:self-start">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700">معاينة مباشرة</span>
              <div className="flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
                {['ar', 'en'].map((l) => (
                  <button key={l} onClick={() => setPreviewLang(l)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${previewLang === l ? 'bg-brand text-white' : 'text-slate-600'}`}>{l === 'ar' ? 'عربي' : 'EN'}</button>
                ))}
              </div>
            </div>
            <div dir={previewLang === 'ar' ? 'rtl' : 'ltr'}>
              <DonationCard method={{ ...m, fields: m.fields }} lang={previewLang} preview />
            </div>
            {!m.is_visible && <p className="mt-2 text-center text-xs text-slate-500">هذه الطريقة مخفية حالياً عن الزوار.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MethodsAdmin() {
  const toast = useToast()
  const [items, setItems] = useState(null)
  const [err, setErr] = useState('')
  const [editing, setEditing] = useState(null)

  async function load() {
    const { data, error } = await supabase.from('donation_methods').select('*').order('sort_order', { ascending: true })
    if (error) return setErr(friendlyError(error))
    setItems(data)
  }
  useEffect(() => { load() }, [])

  async function toggle(m) {
    const { error } = await supabase.from('donation_methods').update({ is_visible: !m.is_visible }).eq('id', m.id)
    if (error) return toast(friendlyError(error), 'error')
    toast(m.is_visible ? 'تم إخفاء الطريقة' : 'أصبحت الطريقة ظاهرة للزوار')
    load()
  }

  async function move(i, dir) {
    const a = [...items]
    const j = i + dir
    if (j < 0 || j >= a.length) return
    ;[a[i], a[j]] = [a[j], a[i]]
    setItems(a)
    const results = await Promise.all(a.map((x, k) => (x.sort_order === k + 1 ? null : supabase.from('donation_methods').update({ sort_order: k + 1 }).eq('id', x.id))).filter(Boolean))
    const failed = results.find((r) => r.error)
    if (failed) toast(friendlyError(failed.error), 'error')
    load()
  }

  async function remove(m) {
    if (!confirm(`حذف «${pick(m.name, 'ar')}» نهائياً؟ لا يمكن التراجع.`)) return
    const { error } = await supabase.from('donation_methods').delete().eq('id', m.id)
    if (error) return toast(friendlyError(error), 'error')
    toast('تم الحذف')
    load()
  }

  if (err) return <Notice type="error">{err}</Notice>
  if (!items) return <p className="p-6 text-center text-slate-500">جارٍ التحميل…</p>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">طرق التبرع</h1>
          <p className="text-sm text-slate-500">{items.filter((x) => x.is_visible).length} ظاهرة من {items.length}</p>
        </div>
        <button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-5 w-5" />إضافة</button>
      </div>

      {items.map((m, i) => {
        const Icon = methodIcons[m.icon] || Heart
        const warns = fieldWarnings(m)
        const needsNetwork = m.kind === 'crypto' && !(m.network && m.network_verified)
        return (
          <div key={m.id} className="card p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-2xl" style={{ background: m.logo_url ? '#fff' : `${m.accent}14`, color: m.accent }}>
                {m.logo_url ? <img src={m.logo_url} alt="" className="h-full w-full object-contain p-1.5" /> : <Icon className="h-6 w-6" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold text-slate-900">{pick(m.name, 'ar')}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${m.is_visible ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{m.is_visible ? 'ظاهرة' : 'مخفية'}</span>
                  <span className="text-slate-400">{KINDS[m.kind]}</span>
                </div>
              </div>
            </div>
            {(needsNetwork || warns.length > 0) && (
              <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                <Alert className="h-4 w-4 shrink-0" />
                <span>{needsNetwork ? 'تحتاج إلى إدخال شبكة التحويل وتأكيدها قبل أن تظهر.' : warns[0]}</span>
              </div>
            )}
            <div className="mt-3 grid grid-cols-5 gap-2">
              <button className="btn-soft col-span-2 min-h-11 px-2 text-sm" onClick={() => setEditing(m)}><Edit className="h-4 w-4" />تعديل</button>
              <button className="grid min-h-11 place-items-center rounded-xl ring-1 ring-slate-200" aria-label={m.is_visible ? 'إخفاء' : 'إظهار'}
                onClick={() => (needsNetwork && !m.is_visible ? setEditing(m) : toggle(m))}>
                {m.is_visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
              <div className="grid grid-cols-2 gap-1">
                <button className="grid min-h-11 place-items-center rounded-xl ring-1 ring-slate-200 disabled:opacity-30" disabled={i === 0} aria-label="نقل لأعلى" onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></button>
                <button className="grid min-h-11 place-items-center rounded-xl ring-1 ring-slate-200 disabled:opacity-30" disabled={i === items.length - 1} aria-label="نقل لأسفل" onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></button>
              </div>
              <button className="grid min-h-11 place-items-center rounded-xl bg-rose-50 text-rose-700" aria-label="حذف" onClick={() => remove(m)}><Trash className="h-5 w-5" /></button>
            </div>
          </div>
        )
      })}

      {editing && (
        <Editor initial={editing} nextOrder={(items.at(-1)?.sort_order || 0) + 1}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </div>
  )
}
