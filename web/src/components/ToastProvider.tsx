import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Toast } from '@cloudiful/ui/feedback'
import { useTranslation } from '../i18n'

type ToastTone = 'success' | 'info' | 'warning' | 'error'

type ToastEntry = {
  id: number
  tone: ToastTone
  title: string
  description?: string
}

export type ToastApi = {
  add: (input: {
    title: string
    description?: string
    tone?: ToastTone
  }) => void
  success: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
  warning: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [toasts, setToasts] = useState<ToastEntry[]>([])
  const nextId = useRef(1)

  const remove = useCallback((id: number) => {
    setToasts((current) => current.filter((entry) => entry.id !== id))
  }, [])

  const add = useCallback(
    (input: { title: string; description?: string; tone?: ToastTone }) => {
      const id = nextId.current++
      setToasts((current) => [
        ...current,
        { ...input, id, tone: input.tone ?? 'info' },
      ])
      window.setTimeout(() => remove(id), 4200)
    },
    [remove],
  )

  const api = useMemo<ToastApi>(
    () => ({
      add,
      success: (title, description) =>
        add({ title, description, tone: 'success' }),
      info: (title, description) => add({ title, description, tone: 'info' }),
      warning: (title, description) =>
        add({ title, description, tone: 'warning' }),
      error: (title, description) => add({ title, description, tone: 'error' }),
    }),
    [add],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-3 top-3 z-50 grid w-[min(22rem,92vw)] gap-1.5"
      >
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            role="status"
            density="compact"
            className="pointer-events-auto"
            tone={toast.tone === 'error' ? 'danger' : toast.tone}
            title={toast.title}
            dismissLabel={t('app.close')}
            onDismiss={() => remove(toast.id)}
          >
            {toast.description?.trim()}
          </Toast>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
