import { useId, useRef } from 'react'
import Button from '../Button/Button'
import { useModal } from '../../hooks/useModal'
import styles from './AlarmDialog.module.css'

// Okno nowego alarmu. Jest montowane tylko wtedy, gdy ma być widoczne; focus, Escape,
// blokada przewijania i zamykanie tłem to wspólne zachowanie okien modalnych (useModal).
function AlarmDialog({ roomName, reason, pending, onShow, onShowAll, onClose }) {
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef(null)
  const overlayProps = useModal(dialogRef, { onClose })

  return (
    <div className={styles.overlay} {...overlayProps}>
      <div
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <h2 id={titleId} className={styles.title}>
          Nowy alarm
        </h2>
        <div id={descId} className={styles.body}>
          <p className={styles.room}>{roomName}</p>
          <p className={styles.reason}>{reason}</p>
        </div>
        {pending > 0 && <p className={styles.pending}>Kolejne alarmy w kolejce: {pending}</p>}
        <div className={styles.actions}>
          <Button onClick={onShow}>Pokaż pomieszczenie</Button>
          <Button variant="neutral" onClick={onShowAll}>
            Pokaż wszystkie alerty
          </Button>
          <Button variant="neutral" onClick={onClose}>
            Zamknij
          </Button>
        </div>
      </div>
    </div>
  )
}

export default AlarmDialog
