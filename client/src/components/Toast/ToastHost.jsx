import { useEffect, useState } from 'react'
import styles from './ToastHost.module.css'

const LIFETIME_MS = 4000
const ERROR_LIFETIME_MS = 6000
const ACTION_LIFETIME_MS = 8000 // czas na decyzję, czy kliknąć "Cofnij"

function ToastItem({ toast, onDismiss }) {
  const { id, type, text, action, shown } = toast
  const [paused, setPaused] = useState(false)
  const lifetime = action ? ACTION_LIFETIME_MS : type === 'error' ? ERROR_LIFETIME_MS : LIFETIME_MS

  // `shown` w zależnościach: podmiana tekstu toastu startuje odliczanie od nowa.
  // Pod kursorem i z focusem w środku toast czeka.
  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => onDismiss(id), lifetime)
    return () => clearTimeout(timer)
  }, [id, shown, lifetime, paused, onDismiss])

  return (
    <div
      className={styles.toast}
      data-type={type}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p className={styles.text}>{text}</p>
      {action && (
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            onDismiss(id)
            action.onClick()
          }}
        >
          {action.label}
        </button>
      )}
      <button type="button" className={styles.close} aria-label="Zamknij" onClick={() => onDismiss(id)}>
        ×
      </button>
    </div>
  )
}

// Kontener jest renderowany zawsze (też pusty): czytniki ekranu zapowiadają tylko to,
// co pojawi się w już istniejącym regionie aria-live. aria-atomic="false" = czytaj
// tylko nowy toast, a nie całą listę.
function ToastHost({ toasts, onDismiss }) {
  return (
    <div className={styles.host} role="status" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

export default ToastHost
