import { Info } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const show = useCallback((message: string) => setToast({ id: Date.now(), message }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center md:bottom-6">
        {toast && (
          <p key={toast.id} className="flex max-w-md items-start gap-2 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-lg">
            <Info size={18} className="shrink-0" aria-hidden /> {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  )
}

/** Call after an action that is not implemented yet: notSaved('Repair closed'). */
export function useNotSaved() {
  const show = useContext(ToastContext)
  return (action: string) => show(`Prototype: not saved. ${action}`)
}
