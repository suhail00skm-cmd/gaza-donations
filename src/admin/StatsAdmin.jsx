import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { pick } from '../lib/i18n'
import { Panel, Notice, friendlyError } from './ui'

function Stat({ label, value }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{Number(value || 0).toLocaleString('ar-EG')}</div>
    </div>
  )
}

export default function StatsAdmin() {
  const [days, setDays] = useState(30)
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    setData(null)
    supabase.rpc('get_stats', { p_days: days }).then(({ data, error }) => {
      if (error) setErr(friendlyError(error))
      else setData(data)
    })
  }, [days])

  if (err) return <Notice type="error">{err}</Notice>
  if (!data) return <p className="p-6 text-center text-slate-500">جارٍ التحميل…</p>

  const daily = data.daily || []
  const max = Math.max(1, ...daily.map((d) => d.visits))
  const methods = [...(data.methods || [])].sort((a, b) => (b.clicks + b.copies) - (a.clicks + a.copies))
  const top = methods[0] && methods[0].clicks + methods[0].copies > 0 ? methods[0] : null
  const maxM = Math.max(1, ...methods.map((m) => m.clicks + m.copies))
  const fmtDay = (d) => new Date(d + 'T00:00:00').toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900">الإحصائيات</h1>
        <select className="field w-auto py-2" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>آخر 7 أيام</option>
          <option value={30}>آخر 30 يوماً</option>
          <option value={90}>آخر 90 يوماً</option>
        </select>
      </div>

      <Notice type="info">هذه الأرقام تحسب الزيارات والضغطات فقط. الضغط على زر التبرع أو نسخ رقم <b>لا يعني</b> أن التبرع تم فعلاً.</Notice>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="زيارات اليوم" value={data.visits_today} />
        <Stat label={`زيارات آخر ${days} يوماً`} value={data.visits_period} />
        <Stat label="كل الزيارات" value={data.total_visits} />
        <div className="card p-4">
          <div className="text-sm text-slate-500">الأكثر تفاعلاً</div>
          <div className="mt-1 truncate text-lg font-bold text-slate-900">{top ? pick(top.name, 'ar') : '—'}</div>
        </div>
      </div>

      <Panel title="الزيارات اليومية">
        <div className="overflow-x-auto">
          <div className="flex h-44 min-w-full items-end gap-1" style={{ width: daily.length > 31 ? daily.length * 10 : undefined }}>
            {daily.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${fmtDay(d.day)}: ${d.visits}`}>
                <div className="w-full rounded-t-md bg-brand transition group-hover:bg-brand-700" style={{ height: `${(d.visits / max) * 100}%`, minHeight: d.visits ? 3 : 1, opacity: d.visits ? 1 : 0.25 }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-400">
            <span>{daily[0] && fmtDay(daily[0].day)}</span>
            <span>{daily.at(-1) && fmtDay(daily.at(-1).day)}</span>
          </div>
        </div>
      </Panel>

      <Panel title="الضغطات على كل طريقة">
        {methods.map((m) => (
          <div key={m.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
              <span className="truncate font-semibold text-slate-800">{pick(m.name, 'ar')}</span>
              <span className="shrink-0 tabular-nums text-slate-500">{m.clicks} ضغطة · {m.copies} نسخ</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand" style={{ width: `${((m.clicks + m.copies) / maxM) * 100}%` }} />
            </div>
          </div>
        ))}
        {!methods.length && <p className="text-sm text-slate-500">لا توجد بيانات بعد.</p>}
      </Panel>
    </div>
  )
}
