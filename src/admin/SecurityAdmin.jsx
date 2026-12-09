import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import { Field, TextInput, Panel, Notice, friendlyError } from './ui'

function ChangePassword() {
  const toast = useToast()
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (p1.length < 10) return setErr('استخدم 10 أحرف على الأقل.')
    if (p1 !== p2) return setErr('كلمتا المرور غير متطابقتين.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: p1 })
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    setP1(''); setP2('')
    toast('تم تغيير كلمة المرور')
  }
  return (
    <Panel title="تغيير كلمة المرور">
      <form onSubmit={submit} className="space-y-3">
        <Field label="كلمة المرور الجديدة"><TextInput type="password" ltr autoComplete="new-password" value={p1} onChange={setP1} /></Field>
        <Field label="تأكيدها"><TextInput type="password" ltr autoComplete="new-password" value={p2} onChange={setP2} /></Field>
        {err && <Notice type="error">{err}</Notice>}
        <button className="btn-primary w-full" disabled={busy}>حفظ</button>
      </form>
    </Panel>
  )
}

function TwoFactor() {
  const toast = useToast()
  const [factors, setFactors] = useState(null)
  const [enroll, setEnroll] = useState(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const { data, error } = await supabase.auth.mfa.listFactors()
    if (error) return setErr(friendlyError(error))
    setFactors(data.totp || [])
  }
  useEffect(() => { load() }, [])

  async function start() {
    setErr(''); setBusy(true)
    // حذف أي محاولة سابقة غير مكتملة
    const { data: all } = await supabase.auth.mfa.listFactors()
    for (const f of (all?.all || []).filter((f) => f.status !== 'verified')) {
      await supabase.auth.mfa.unenroll({ factorId: f.id })
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Owner ' + Date.now() })
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    setEnroll(data)
  }

  async function verify() {
    setErr(''); setBusy(true)
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code: code.trim() })
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    setEnroll(null); setCode('')
    toast('تم تفعيل المصادقة الثنائية')
    load()
  }

  async function disable(id) {
    if (!confirm('إيقاف المصادقة الثنائية؟ سيصبح حسابك أقل أماناً.')) return
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id })
    if (error) return toast(friendlyError(error), 'error')
    await supabase.auth.refreshSession()
    toast('تم إيقاف المصادقة الثنائية')
    load()
  }

  if (!factors) return <Panel title="المصادقة الثنائية"><p className="text-sm text-slate-500">…</p></Panel>

  return (
    <Panel title="المصادقة الثنائية (موصى بها)">
      {err && <Notice type="error">{err}</Notice>}
      {factors.length > 0 ? (
        <>
          <Notice type="ok">المصادقة الثنائية مفعّلة. سيُطلب منك رمز من تطبيق المصادقة عند كل تسجيل دخول.</Notice>
          <button className="btn-danger w-full" onClick={() => disable(factors[0].id)}>إيقاف المصادقة الثنائية</button>
        </>
      ) : enroll ? (
        <div className="space-y-3">
          <p className="text-sm leading-6 text-slate-600">١) ثبّت تطبيق <b>Google Authenticator</b> أو <b>Microsoft Authenticator</b>.<br />٢) من الهاتف نفسه: انسخ المفتاح بالأسفل وأضفه يدوياً في التطبيق (أو امسح الرمز من جهاز آخر).<br />٣) اكتب الرمز المكوّن من 6 أرقام.</p>
          <div className="mx-auto w-48 rounded-2xl bg-white p-2 ring-1 ring-slate-200"><img src={enroll.totp.qr_code} alt="QR" className="w-full" /></div>
          <div className="break-all rounded-xl bg-slate-50 p-3 text-center font-mono text-sm ring-1 ring-slate-200 select-all" dir="ltr">{enroll.totp.secret}</div>
          <TextInput inputMode="numeric" autoComplete="one-time-code" ltr maxLength={6} value={code} onChange={setCode} className="field text-center text-2xl tracking-[.5em]" placeholder="000000" />
          <button className="btn-primary w-full" disabled={busy || code.length < 6} onClick={verify}>تأكيد التفعيل</button>
        </div>
      ) : (
        <>
          <p className="text-sm leading-6 text-slate-600">تضيف طبقة حماية: حتى لو عرف أحد كلمة مرورك، لن يستطيع الدخول دون الرمز من هاتفك.</p>
          <button className="btn-soft w-full" disabled={busy} onClick={start}>تفعيل المصادقة الثنائية</button>
        </>
      )}
    </Panel>
  )
}

export default function SecurityAdmin() {
  const toast = useToast()
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">الأمان</h1>
      <TwoFactor />
      <ChangePassword />
      <Panel title="تسجيل الخروج من كل الأجهزة">
        <p className="text-sm leading-6 text-slate-600">إذا شككت أن أحداً دخل إلى حسابك، غيّر كلمة المرور ثم اضغط هنا.</p>
        <button className="btn-ghost w-full" onClick={async () => { await supabase.auth.signOut({ scope: 'global' }); toast('تم تسجيل الخروج من كل الأجهزة') }}>تسجيل الخروج من كل الأجهزة</button>
      </Panel>
    </div>
  )
}
