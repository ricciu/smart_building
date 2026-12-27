import { useCallback, useMemo, useRef, useState } from 'react'
import { ToastContext } from './useToast'
import ToastHost from './ToastHost'

// Tyle toastów naraz; starsze znikają, żeby nie zasłonić strony przy serii zdarzeń.
const MAX_TOASTS = 5

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const show = useCallback((type, text, { key, action } = {}) => {
    const id = nextId.current++
    setToasts((prev) => {
      const same = key === undefined ? undefined : prev.find((item) => item.key === key)
      // `shown` rośnie przy każdej podmianie, dzięki czemu toast dostaje nowe 4 s
      if (same) {
        return prev.map((item) =>
          item === same ? { ...item, type, text, action, shown: item.shown + 1 } : item
        )
      }
      return [...prev, { id, key, type, text, action, shown: 0 }].slice(-MAX_TOASTS)
    })
  }, [])

  // Obiekt jest stały między renderami, więc można go bezpiecznie dawać do zależności efektów.
  const api = useMemo(
    () => ({
      info: (text, options) => show('info', text, options),
      success: (text, options) => show('success', text, options),
      warning: (text, options) => show('warning', text, options),
      error: (text, options) => show('error', text, options),
    }),
    [show]
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastHost toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}
