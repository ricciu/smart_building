import { useId, useRef } from 'react'
import Button from '../Button/Button'
import RemedyButtons from '../RemedyButtons/RemedyButtons'
import { useModal } from '../../hooks/useModal'
import styles from './AlarmDialog.module.css'

// Okno nowego alarmu: przyczyna i naprawa w jednym miejscu. Jest montowane tylko wtedy, gdy ma
// być widoczne; focus, Escape, blokada przewijania i zamykanie tłem to wspólne zachowanie okien
// modalnych (useModal). `room` to aktualny stan pokoju, a `reason` powód z chwili alarmu.
// Focus startuje na "Pokaż pomieszczenie", a nie na naprawie: okno wyskakuje samo, więc
// przypadkowy Enter nie może niczego przełączyć w budynku.
function AlarmDialog({ room, roomName, reason, pending, onShow, onShowAll, onClose }) {
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef(null)
  const showRef = useRef(null)
  const overlayProps = useModal(dialogRef, { onClose, initialFocusRef: showRef })
  const resolved = room?.status === 'ok'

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
          Alarm: {roomName}
        </h2>
        <div id={descId} className={styles.body}>
          <p>{reason}.</p>
          {resolved && <p className={styles.pending}>Problem już ustąpił.</p>}
          {pending > 0 && <p className={styles.pending}>Kolejne alarmy w kolejce: {pending}</p>}
        </div>
        {room && !resolved && <RemedyButtons room={room} primary onFixed={onClose} />}
        <div className={styles.actions}>
          <Button ref={showRef} variant="neutral" onClick={onShow}>
            Pokaż pomieszczenie
          </Button>
          {pending > 0 && (
            <Button variant="neutral" onClick={onShowAll}>
              Wszystkie alerty
            </Button>
          )}
          <Button variant="neutral" onClick={onClose}>
            Zamknij
          </Button>
        </div>
      </div>
    </div>
  )
}

export default AlarmDialog
