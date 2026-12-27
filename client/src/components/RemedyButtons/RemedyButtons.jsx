import Button from '../Button/Button'
import { useRemedy } from '../../hooks/useRemedy'
import { getRemedies } from '../../utils/alerts'
import styles from './RemedyButtons.module.css'

// Przyciski naprawy alertu, wspólne dla okna alarmu, formularza pokoju i panelu alertów.
// Gdy użytkownik nie ma uprawnień do potrzebnego urządzenia, zamiast przycisku jest informacja,
// kto może to zrobić. Gdy nie ma czego naprawiać jednym kliknięciem, nie renderuje nic.
// `primary`: pierwsza naprawa jest główną akcją; `onFixed` woła się po udanym zapisie.
function RemedyButtons({ room, primary = false, onFixed }) {
  const { busy, apply } = useRemedy()
  const { remedies, blocked } = getRemedies(room)

  async function handleClick(remedy) {
    if (await apply(room, remedy)) onFixed?.()
  }

  if (blocked) {
    return (
      <p className={styles.blocked}>
        Nie masz uprawnień, żeby to naprawić. Może to zrobić administrator.
      </p>
    )
  }
  if (remedies.length === 0) return null

  return (
    <div className={styles.actions}>
      {remedies.map((remedy, index) => (
        <Button
          key={remedy.device}
          type="button"
          variant={primary && index === 0 ? 'primary' : 'neutral'}
          disabled={busy !== null}
          aria-label={`${remedy.label}: ${room.name}`}
          onClick={() => handleClick(remedy)}
        >
          {busy === remedy.device ? 'Zapisywanie…' : remedy.label}
        </Button>
      ))}
    </div>
  )
}

export default RemedyButtons
