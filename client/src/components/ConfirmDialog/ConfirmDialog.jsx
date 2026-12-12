import { useId, useRef } from 'react'
import Button from '../Button/Button'
import { useModal } from '../../hooks/useModal'
import styles from './ConfirmDialog.module.css'

// Okno potwierdzenia nieodwracalnej akcji (zamiast window.confirm): opisuje skutek własnymi
// słowami, a fokus startuje na "Anuluj", żeby przypadkowe Enter niczego nie zniszczyło.
// Focus, Escape, blokada przewijania i zamykanie tłem to wspólne zachowanie okien modalnych
// (useModal); w trakcie wykonywania akcji (`busy`) okno nie daje się zamknąć.
function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = 'Anuluj',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const overlayProps = useModal(dialogRef, {
    onClose: () => {
      if (!busy) onCancel()
    },
    initialFocusRef: cancelRef,
  })

  return (
    <div className={styles.overlay} {...overlayProps}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        data-danger={danger}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <div id={descId} className={styles.body}>
          {children}
        </div>
        <div className={styles.actions}>
          <Button ref={cancelRef} variant="neutral" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>
            {busy ? 'Chwileczkę…' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog
