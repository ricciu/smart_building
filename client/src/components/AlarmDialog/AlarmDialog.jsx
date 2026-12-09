import { useEffect, useId, useRef } from 'react'
import Button from '../Button/Button'
import styles from './AlarmDialog.module.css'

// Okno nowego alarmu. Jest montowane tylko wtedy, gdy ma być widoczne,
// więc focus i blokada przewijania żyją w efektach montowania.
function AlarmDialog({ roomName, reason, pending, onShow, onClose }) {
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef(null)
  const pressedOnBackdrop = useRef(false)

  // po otwarciu focus na pierwszym przycisku; po zamknięciu wraca tam, gdzie był
  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current.querySelector('button')?.focus()
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])

  // przy otwartym oknie strona pod spodem się nie przewija
  useEffect(() => {
    const { body, documentElement } = document
    const { overflow, paddingRight } = body.style
    const scrollbar = window.innerWidth - documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px` // bez skoku układu
    return () => {
      body.style.overflow = overflow
      body.style.paddingRight = paddingRight
    }
  }, [])

  // Escape zamyka; Tab krąży tylko po przyciskach okna (focus nie ucieka na stronę)
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const buttons = dialogRef.current.querySelectorAll('button')
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (!dialogRef.current.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      className={styles.overlay}
      // tło zamyka okno tylko, gdy kliknięcie zaczęło się i skończyło na tle
      // (zaznaczanie tekstu w karcie i puszczenie myszy poza nią nie zamyka okna)
      onMouseDown={(e) => {
        pressedOnBackdrop.current = e.target === e.currentTarget
      }}
      onClick={(e) => {
        if (pressedOnBackdrop.current && e.target === e.currentTarget) onClose()
      }}
    >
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
          <Button variant="neutral" onClick={onClose}>
            Zamknij
          </Button>
        </div>
      </div>
    </div>
  )
}

export default AlarmDialog
