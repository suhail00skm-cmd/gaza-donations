import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { applyTheme } from '../lib/site'
import { isHexColor, safeUrl } from '../lib/utils'
import { useToast } from '../components/Toast'
import { BiField, Field, TextInput, Toggle, Panel, Notice, ImageUpload, friendlyError } from './ui'
import { Plus, Trash, ArrowUp, Eye } from '../components/Icons'

const PRESETS = ['#059669', '#047857', '#0d9488', '#0f766e', '#15803d', '#0369a1', '#7c3aed', '#be123c']

function ListEditor({ title, items, onChange, render, empty }) {
  return (
    <Panel title={title} actions={<button className="btn-soft min-h-10 px-3 text-sm" onClick={() => onChange([...items, empty()])}><Plus className="h-4 w-4" />إضافة</button>}>
      {items.map((it, i) => (
        <div key={i} className="space-y-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-500">#{i + 1}</span>
            <div className="flex gap-2">
              <button className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-slate-200 disabled:opacity-30" disabled={i === 0} aria-label="أعلى"
                onClick={() => { const a = [...items]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; onChange(a) }}><ArrowUp className="h-4 w-4" /></button>
              <button className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-700" aria-label="حذف"
                onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash className="h-4 w-4" /></button>
            </div>
          </div>
          {render(it, (v) => onChange(items.map((x, j) => (j === i ? v : x))))}
        </div>
      ))}
    </Panel>
  )
}

export default function SettingsAdmin() {
  const toast = useToast()
  const [s, setS] = useState(null)
  const [saved, setSaved] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    supabase.from('site_settings').select('data').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (error) return setErr(friendlyError(error))
      const d = data?.data || {}
      setS(d); setSaved(JSON.stringify(d))
    })
  }, [])

  // معاينة اللون مباشرة داخل لوحة التحكم
  useEffect(() => { if (s) applyTheme(s) }, [s?.primary_color]) // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <Notice type="error">{err}</Notice>
  if (!s) return <p className="p-6 text-center text-slate-500">جارٍ التحميل…</p>

  const set = (k, v) => setS((x) => ({ ...x, [k]: v }))
  const dirty = JSON.stringify(s) !== saved
  const langs = s.enabled_langs?.length ? s.enabled_langs : ['ar', 'en']

  function validate() {
    if (!isHexColor(s.primary_color)) return 'اللون الأساسي يجب أن يكون بصيغة مثل #059669'
    if (s.contact_whatsapp_url && !safeUrl(s.contact_whatsapp_url)) return 'رابط واتساب يجب أن يبدأ بـ https://'
    if (s.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contact_email)) return 'البريد الإلكتروني غير صحيح.'
    if (!langs.length) return 'يجب تفعيل لغة واحدة على الأقل.'
    return ''
  }

  async function save() {
    const v = validate()
    if (v) return setErr(v)
    setErr(''); setBusy(true)
    const { error } = await supabase.from('site_settings').upsert({ id: 1, data: s, updated_at: new Date().toISOString() })
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    setSaved(JSON.stringify(s))
    try { localStorage.removeItem('preview_settings') } catch { /* ignore */ }
    toast('تم الحفظ والنشر على الموقع')
  }

  function preview() {
    try {
      localStorage.setItem('preview_settings', JSON.stringify(s))
      window.open('/?preview=1', '_blank', 'noopener')
    } catch {
      toast('تعذّر فتح المعاينة', 'error')
    }
  }

  function toggleLang(l, on) {
    const next = on ? [...new Set([...langs, l])] : langs.filter((x) => x !== l)
    if (!next.length) return
    setS((x) => ({ ...x, enabled_langs: next, default_lang: next.includes(x.default_lang) ? x.default_lang : next[0] }))
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">النصوص والتصميم</h1>
        <p className="text-sm text-slate-500">عدّل ثم اضغط «معاينة» لرؤية النتيجة، ثم «حفظ ونشر».</p>
      </div>
      {err && <Notice type="error">{err}</Notice>}

      <Panel title="الهوية والألوان">
        <BiField label="اسم المنصة" value={s.brand_name} onChange={(v) => set('brand_name', v)} />
        <ImageUpload label="الشعار (اختياري)" folder="brand" maxSize={300} value={s.logo_url} onChange={(v) => set('logo_url', v)} />
        <div>
          <span className="label">اللون الأساسي</span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((c) => (
              <button key={c} onClick={() => set('primary_color', c)} aria-label={c}
                className={`h-11 w-11 rounded-xl ring-offset-2 transition ${s.primary_color === c ? 'ring-2 ring-slate-900' : ''}`} style={{ background: c }} />
            ))}
            <input type="color" value={isHexColor(s.primary_color) ? s.primary_color : '#059669'} onChange={(e) => set('primary_color', e.target.value)}
              className="h-11 w-14 cursor-pointer rounded-xl border border-slate-200 bg-white p-1" aria-label="لون مخصص" />
          </div>
        </div>
      </Panel>

      <Panel title="القسم الرئيسي">
        <BiField label="العنوان الرئيسي" value={s.hero_title} onChange={(v) => set('hero_title', v)} textarea rows={2} />
        <BiField label="الوصف" value={s.hero_subtitle} onChange={(v) => set('hero_subtitle', v)} textarea />
        <BiField label="نص الزر الرئيسي" value={s.cta_label} onChange={(v) => set('cta_label', v)} />
        <ImageUpload label="الصورة الرئيسية (اختياري — يظهر رسم بديل إن لم تُرفع)" folder="hero" maxSize={1600} value={s.hero_image_url} onChange={(v) => set('hero_image_url', v)} />
      </Panel>

      <Panel title="عناوين الأقسام">
        <BiField label="عنوان قسم طرق التبرع" value={s.methods_title} onChange={(v) => set('methods_title', v)} />
        <BiField label="وصف قسم طرق التبرع" value={s.methods_subtitle} onChange={(v) => set('methods_subtitle', v)} textarea rows={2} />
        <BiField label="عنوان «كيف تتبرع»" value={s.how_title} onChange={(v) => set('how_title', v)} />
        <BiField label="عنوان الأسئلة الشائعة" value={s.faq_title} onChange={(v) => set('faq_title', v)} />
      </Panel>

      <ListEditor title="خطوات التبرع" items={s.how_steps || []} onChange={(v) => set('how_steps', v)}
        empty={() => ({ title: { ar: '', en: '' }, text: { ar: '', en: '' } })}
        render={(it, up) => (<>
          <BiField label="العنوان" value={it.title} onChange={(v) => up({ ...it, title: v })} />
          <BiField label="الشرح" value={it.text} onChange={(v) => up({ ...it, text: v })} textarea rows={2} />
        </>)} />

      <ListEditor title="الأسئلة الشائعة" items={s.faq || []} onChange={(v) => set('faq', v)}
        empty={() => ({ q: { ar: '', en: '' }, a: { ar: '', en: '' } })}
        render={(it, up) => (<>
          <BiField label="السؤال" value={it.q} onChange={(v) => up({ ...it, q: v })} />
          <BiField label="الجواب" value={it.a} onChange={(v) => up({ ...it, a: v })} textarea />
        </>)} />

      <Panel title="معلومات التواصل">
        <BiField label="عنوان القسم" value={s.contact_title} onChange={(v) => set('contact_title', v)} />
        <BiField label="نص القسم" value={s.contact_text} onChange={(v) => set('contact_text', v)} textarea rows={2} />
        <Field label="رقم واتساب"><TextInput ltr type="tel" value={s.contact_whatsapp} onChange={(v) => set('contact_whatsapp', v)} /></Field>
        <Field label="رابط واتساب" hint="يبدأ بـ https://"><TextInput ltr type="url" value={s.contact_whatsapp_url} onChange={(v) => set('contact_whatsapp_url', v)} /></Field>
        <Field label="البريد الإلكتروني (اختياري — يُخفى إن كان فارغاً)"><TextInput ltr type="email" value={s.contact_email} onChange={(v) => set('contact_email', v)} /></Field>
      </Panel>

      <Panel title="التذييل ومحركات البحث">
        <BiField label="نص التذييل" value={s.footer_text} onChange={(v) => set('footer_text', v)} textarea rows={2} />
        <BiField label="وصف الموقع لمحركات البحث" value={s.seo_description} onChange={(v) => set('seo_description', v)} textarea rows={2} />
      </Panel>

      <Panel title="اللغات">
        <Toggle label="العربية" checked={langs.includes('ar')} onChange={(v) => toggleLang('ar', v)} />
        <Toggle label="English" checked={langs.includes('en')} onChange={(v) => toggleLang('en', v)} />
        <Field label="اللغة الافتراضية للزوار">
          <select className="field" value={s.default_lang || 'ar'} onChange={(e) => set('default_lang', e.target.value)}>
            {langs.map((l) => <option key={l} value={l}>{l === 'ar' ? 'العربية' : 'English'}</option>)}
          </select>
        </Field>
      </Panel>

      {/* أزرار ثابتة أسفل الشاشة */}
      <div className="sticky bottom-20 z-20 md:bottom-4">
        <div className="card flex gap-2 p-2 shadow-lg">
          <button className="btn-ghost flex-1" onClick={preview}><Eye className="h-5 w-5" />معاينة</button>
          <button className="btn-primary flex-[1.4]" onClick={save} disabled={busy || !dirty}>{busy ? 'جارٍ الحفظ…' : dirty ? 'حفظ ونشر' : 'محفوظ ✓'}</button>
        </div>
      </div>
    </div>
  )
}
