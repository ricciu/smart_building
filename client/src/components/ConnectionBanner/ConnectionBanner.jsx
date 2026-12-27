import { useState } from 'react'
import Button from '../Button/Button'
import { useRooms } from '../../data/useRooms'
import styles from './ConnectionBanner.module.css'

// Stały pasek pod nagłówkiem, dopóki nie uda się pobrać danych. Toast by zniknął, a strona
// ze starymi odczytami wyglądałaby jak działająca.
function ConnectionBanner() {
  const { error, lastUpdated, reload } = useRooms()
  const [retrying, setRetrying] = useState(false)

  async function handleRetry() {
    setRetrying(true)
    try {
      await reload()
    } finally {
      setRetrying(false)
    }
  }

  // region alertu istnieje zawsze, żeby czytnik ekranu ogłosił pojawienie się treści
  return (
    <div role="alert">
      {error && (
        <div className={styles.banner}>
          <div className={styles.text}>
            <p className={styles.title}>
              {lastUpdated
                ? `Odczyty mogą być nieaktualne, ostatnie są z ${lastUpdated.toLocaleTimeString('pl-PL')}`
                : 'Nie udało się pobrać danych'}
            </p>
            <p className={styles.sub}>{error}. Próbujemy ponownie co 10 sekund.</p>
          </div>
          <Button variant="neutral" disabled={retrying} onClick={handleRetry}>
            {retrying ? 'Łączenie…' : 'Spróbuj teraz'}
          </Button>
        </div>
      )}
    </div>
  )
}

export default ConnectionBanner
