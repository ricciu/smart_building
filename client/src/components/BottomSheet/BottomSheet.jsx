import { useId, useRef } from 'react'
import { useModal } from '../../hooks/useModal'
import styles from './BottomSheet.module.css'

// Arkusz wysuwany od dołu ekranu (używany na telefonie i tablecie do sterowania pokojem).
// Jest montowany tylko wtedy, gdy ma być widoczny. Focus, Escape, blokada przewijania
// i zamykanie tłem to wspólne zachowanie okien modalnych (useModal). `returnFocus` zwraca
// element, który ma dostać focus po zamknięciu (tu: kafelek pokoju).
function BottomSheet({ title, onClose, returnFocus, children }) {
  const titleId = useId()
  const sheetRef = useRef(null)
  const closeRef = useRef(null)
  const overlayProps = useModal(sheetRef, { onClose, initialFocusRef: closeRef, returnFocus })

  return (
    <div className={styles.overlay} {...overlayProps}>
      <div ref={sheetRef} className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        {/* uchwyt jest tylko wskazówką wizualną, że arkusz wysuwa się od dołu */}
        <div className={styles.handle} aria-hidden="true" />
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            aria-label="Zamknij"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  )
}

export default BottomSheet
