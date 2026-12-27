import { Link } from 'react-router-dom'
import styles from './RenameHint.module.css'

// Podpowiedź przy pierwszym uruchomieniu: pomieszczenia mają jeszcze nazwy domyślne
// ("Pokój 1", "Pokój 2"…). Dashboard pokazuje ją tylko administratorowi, dopóki jej nie ukryje.
function RenameHint({ onDismiss }) {
  return (
    <div className={styles.hint} role="note">
      <p>Pomieszczenia mają jeszcze domyślne nazwy.</p>
      <div className={styles.actions}>
        <Link to="/settings" className={styles.action}>
          Zmień nazwy
        </Link>
        <button type="button" className={styles.action} onClick={onDismiss}>
          Ukryj
        </button>
      </div>
    </div>
  )
}

export default RenameHint
