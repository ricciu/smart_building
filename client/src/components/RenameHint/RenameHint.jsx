import { Link } from 'react-router-dom'
import Button from '../Button/Button'
import styles from './RenameHint.module.css'

// Podpowiedź przy pierwszym uruchomieniu: pomieszczenia mają jeszcze nazwy domyślne
// ("Pokój 1", "Pokój 2"…). Dashboard pokazuje ją tylko administratorowi, dopóki jej nie ukryje.
function RenameHint({ onDismiss }) {
  return (
    <div className={styles.hint} role="note">
      <div className={styles.text}>
        <p className={styles.title}>Nadaj pomieszczeniom własne nazwy</p>
        <p className={styles.sub}>
          Wszystkie pomieszczenia mają jeszcze nazwy domyślne (Pokój 1, Pokój 2…). Z własnymi nazwami,
          np. „Salon” czy „Sypialnia”, domownicy szybciej znajdą właściwy pokój.
        </p>
      </div>
      <div className={styles.actions}>
        <Link to="/settings" className={styles.link}>
          Przejdź do Ustawień
        </Link>
        <Button variant="neutral" onClick={onDismiss}>
          Ukryj
        </Button>
      </div>
    </div>
  )
}

export default RenameHint
