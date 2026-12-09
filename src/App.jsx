import { lazy, Suspense } from 'react'
import { ToastProvider } from './components/Toast'
import Home from './pages/Home'

// لوحة التحكم تُحمَّل فقط عند فتح /admin حتى تبقى الصفحة الرئيسية سريعة
const AdminApp = lazy(() => import('./admin/AdminApp'))

export default function App() {
  const isAdmin = location.pathname === '/admin' || location.pathname.startsWith('/admin/')
  return (
    <ToastProvider>
      {isAdmin
        ? (
          <Suspense fallback={<div className="grid min-h-dvh place-items-center text-slate-500">…</div>}>
            <AdminApp />
          </Suspense>
        )
        : <Home />}
    </ToastProvider>
  )
}
