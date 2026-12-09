import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { applyTheme } from '../lib/site'
import { useToast } from '../components/Toast'
import { Field, TextInput, Notice, friendlyError } from './ui'
import { Heart, Lock, Shield, Logout, Settings, Chart, Card, External } from '../components/Icons'
import MethodsAdmin from './MethodsAdmin'
import SettingsAdmin from './SettingsAdmin'
import StatsAdmin from './StatsAdmin'
import SecurityAdmin from './SecurityAdmin'

function Shell({ children }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-slate-50 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-white shadow-sm"><Lock className="h-7 w-7" /></span>
          <h1 className="mt-4 text-xl font-bold text-slate-900">لوحة تحكم المالك</h1>
        </div>
        <div className="card p-5 sm:p-6">{children}</div>
      </div>
    </div>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [mode, setMode] = useState('login')
  const [sent, setSent] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) setErr(friendlyError(error))
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/admin/reset` })
      if (error) setErr(friendlyError(error))
      else setSent(true)
    }
    setBusy(false)
  }

  return (
    <Shell>
      <form onSubmit={submit} className="space-y-4">
        <Field label="البريد الإلكتروني">
          <TextInput type="email" ltr autoComplete="username" required value={email} onChange={setEmail} />
        </Field>
        {mode === 'login' && (
          <Field label="كلمة المرور">
            <TextInput type="password" ltr autoComplete="current-password" required value={password} onChange={setPassword} />
          </Field>
        )}
        {err && <Notice type="error">{err}</Notice>}
        {sent && <Notice type="ok">إذا كان البريد مسجلاً، ستصلك رسالة فيها رابط لتعيين كلمة مرور جديدة. افتح الرابط من نفس الهاتف.</Notice>}
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? '…' : mode === 'login' ? 'تسجيل الدخول' : 'إرسال رابط الاستعادة'}
        </button>
        <button type="button" className="w-full py-2 text-sm font-semibold text-brand-700"
          onClick={() => { setMode(mode === 'login' ? 'reset' : 'login'); setErr(''); setSent(false) }}>
          {mode === 'login' ? 'نسيت كلمة المرور؟' : 'العودة لتسجيل الدخول'}
        </button>
      </form>
    </Shell>
  )
}

function ResetPassword({ onDone }) {
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function submit(e) {
    e.preventDefault()
    setErr('')
    if (p1.length < 10) return setErr('استخدم 10 أحرف على الأقل.')
    if (p1 !== p2) return setErr('كلمتا المرور غير متطابقتين.')
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: p1 })
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    onDone()
  }
  return (
    <Shell>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-6 text-slate-600">اكتب كلمة مرور جديدة قوية.</p>
        <Field label="كلمة المرور الجديدة"><TextInput type="password" ltr autoComplete="new-password" value={p1} onChange={setP1} /></Field>
        <Field label="تأكيد كلمة المرور"><TextInput type="password" ltr autoComplete="new-password" value={p2} onChange={setP2} /></Field>
        {err && <Notice type="error">{err}</Notice>}
        <button className="btn-primary w-full" disabled={busy}>حفظ كلمة المرور</button>
      </form>
    </Shell>
  )
}

function MfaChallenge({ onDone }) {
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    const { data, error } = await supabase.auth.mfa.listFactors()
    const factor = data?.totp?.[0]
    if (error || !factor) { setBusy(false); return setErr(friendlyError(error) || 'لا يوجد عامل تحقق.') }
    const { error: e2 } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() })
    setBusy(false)
    if (e2) return setErr(friendlyError(e2))
    onDone()
  }
  return (
    <Shell>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm leading-6 text-slate-600">افتح تطبيق المصادقة (مثل Google Authenticator) واكتب الرمز المكوّن من 6 أرقام.</p>
        <TextInput inputMode="numeric" autoComplete="one-time-code" ltr maxLength={6} value={code} onChange={setCode} className="field text-center text-2xl tracking-[.5em]" />
        {err && <Notice type="error">{err}</Notice>}
        <button className="btn-primary w-full" disabled={busy || code.length < 6}>تحقق</button>
        <button type="button" className="w-full py-2 text-sm text-slate-500" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </form>
    </Shell>
  )
}

function ClaimOwner({ email, onDone }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function claim() {
    setBusy(true); setErr('')
    const { error } = await supabase.rpc('claim_owner')
    setBusy(false)
    if (error) return setErr(friendlyError(error))
    onDone()
  }
  return (
    <Shell>
      <div className="space-y-4">
        <Notice type="info">هذه خطوة لمرة واحدة فقط. بعد تأكيد الملكية لن يستطيع أي حساب آخر أن يصبح مديراً للموقع.</Notice>
        <p className="text-sm leading-6 text-slate-700">الحساب الحالي: <b dir="ltr">{email}</b></p>
        {err && <Notice type="error">{err}</Notice>}
        <button className="btn-primary w-full" onClick={claim} disabled={busy}><Shield className="h-5 w-5" />تأكيد أنني مالك الموقع</button>
        <button className="w-full py-2 text-sm text-slate-500" onClick={() => supabase.auth.signOut()}>ليس حسابي — تسجيل الخروج</button>
      </div>
    </Shell>
  )
}

const TABS = [
  { id: 'methods', label: 'طرق التبرع', icon: Card },
  { id: 'settings', label: 'النصوص والتصميم', icon: Settings },
  { id: 'stats', label: 'الإحصائيات', icon: Chart },
  { id: 'security', label: 'الأمان', icon: Shield }
]

function Dashboard({ email }) {
  const [tab, setTab] = useState(() => {
    try { return sessionStorage.getItem('admin_tab') || 'methods' } catch { return 'methods' }
  })
  const go = (id) => {
    setTab(id)
    try { sessionStorage.setItem('admin_tab', id) } catch { /* ignore */ }
    window.scrollTo({ top: 0 })
  }
  return (
    <div className="min-h-dvh bg-slate-50 pb-28 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><Heart className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold leading-tight text-slate-900">لوحة التحكم</div>
            <div className="truncate text-xs text-slate-500" dir="ltr">{email}</div>
          </div>
          <a href="/" target="_blank" rel="noopener" className="btn-ghost min-h-10 px-3 text-sm"><External className="h-4 w-4" />الموقع</a>
          <button className="grid h-10 w-10 place-items-center rounded-xl text-slate-600 ring-1 ring-slate-200" aria-label="تسجيل الخروج"
            onClick={() => supabase.auth.signOut()}><Logout className="h-5 w-5 rtl:-scale-x-100" /></button>
        </div>
        <nav className="mx-auto hidden max-w-5xl gap-1 px-4 pb-2 md:flex">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => go(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${tab === t.id ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}>
              <t.icon className="h-4 w-4" />{t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:py-8">
        {tab === 'methods' && <MethodsAdmin />}
        {tab === 'settings' && <SettingsAdmin />}
        {tab === 'stats' && <StatsAdmin />}
        {tab === 'security' && <SecurityAdmin />}
      </main>

      {/* شريط تنقل سفلي للهاتف */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => go(t.id)}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${tab === t.id ? 'text-brand-700' : 'text-slate-500'}`}>
            <t.icon className="h-6 w-6" />{t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function AdminApp() {
  const toast = useToast()
  const [session, setSession] = useState(undefined)
  const [recovery, setRecovery] = useState(location.pathname === '/admin/reset')
  const [status, setStatus] = useState('loading') // loading | mfa | claim | denied | owner

  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
    document.title = 'لوحة التحكم'
    const robots = document.querySelector('meta[name="robots"]')
    robots?.setAttribute('content', 'noindex, nofollow')
    if (supabase) {
      supabase.from('site_settings').select('data').eq('id', 1).maybeSingle().then(({ data }) => data && applyTheme(data.data))
    }
  }, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const evaluate = useCallback(async () => {
    if (!session) return
    setStatus('loading')
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') return setStatus('mfa')
    const [{ data: exists }, { data: mine }] = await Promise.all([
      supabase.rpc('owner_exists'),
      supabase.from('owner_admin').select('user_id').eq('user_id', session.user.id).maybeSingle()
    ])
    if (mine) return setStatus('owner')
    setStatus(exists ? 'denied' : 'claim')
  }, [session])

  useEffect(() => { if (session && !recovery) evaluate() }, [session, recovery, evaluate])

  if (!supabase) {
    return <Shell><Notice type="warn">لم يتم ربط الموقع بـ Supabase بعد. أضف المتغيرين VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY في إعدادات Vercel ثم أعد النشر.</Notice></Shell>
  }
  if (session === undefined) return <div className="grid min-h-dvh place-items-center text-slate-500">جارٍ التحميل…</div>
  if (recovery && session) {
    return <ResetPassword onDone={() => { setRecovery(false); history.replaceState(null, '', '/admin'); toast('تم تغيير كلمة المرور') }} />
  }
  if (recovery && !session) {
    return <Shell><Notice type="warn">رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطاً جديداً.</Notice><a href="/admin" className="btn-primary mt-4 w-full">العودة</a></Shell>
  }
  if (!session) return <Login />
  if (status === 'loading') return <div className="grid min-h-dvh place-items-center text-slate-500">جارٍ التحقق من الصلاحيات…</div>
  if (status === 'mfa') return <MfaChallenge onDone={evaluate} />
  if (status === 'claim') return <ClaimOwner email={session.user.email} onDone={() => { toast('تم تأكيد ملكيتك للموقع'); evaluate() }} />
  if (status === 'denied') {
    return (
      <Shell>
        <Notice type="error">هذا الحساب ليس مالك الموقع، ولا يملك أي صلاحيات.</Notice>
        <button className="btn-ghost mt-4 w-full" onClick={() => supabase.auth.signOut()}>تسجيل الخروج</button>
      </Shell>
    )
  }
  return <Dashboard email={session.user.email} />
}
