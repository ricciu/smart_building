import { useEffect } from 'react'
import styles from './ToastHost.module.css'

const LIFETIME_MS = 4000
const ERROR_LIFETIME_MS = 6000

function ToastItem({ toast, onDismiss }) {
  const { id, type, text, shown } = toast
  const lifetime = type === 'error' ? ERROR_LIFETIME_MS : LIFETIME_MS

  // `shown` w zależnościach: podmiana tekstu toastu startuje odliczanie od nowa
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), lifetime)
    return () => clearTimeout(timer)
  }, [id, shown, lifetime, onDismiss])

  return (
    <div className={styles.toast} data-type={type}>
      <p className={styles.text}>{text}</p>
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
