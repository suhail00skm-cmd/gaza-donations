import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { Check, Alert } from './Icons'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const show = useCallback((message, type = 'success') => {
    clearTimeout(timer.current)
    setToast({ message, type, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), 2600)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {toast && (
          <div key={toast.id} role="status"
            className="toast-in pointer-events-auto absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 flex w-[calc(100%-2rem)] max-w-sm items-center gap-3 rounded-2xl bg-slate-900/95 px-4 py-3.5 text-[15px] text-white shadow-xl backdrop-blur">
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${toast.type === 'error' ? 'bg-rose-500' : 'bg-brand'}`}>
              {toast.type === 'error' ? <Alert className="h-4 w-4" /> : <Check className="h-4 w-4" />}
            </span>
            <span className="leading-snug">{toast.message}</span>
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  )
}
