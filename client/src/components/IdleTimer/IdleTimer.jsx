import { useEffect, useState } from 'react'
import { getIdleTimeLeft } from '../../auth/idle'
import styles from './IdleTimer.module.css'

const WARN_MS = 5 * 60 * 1000

// 1785000 -> "29:45"
function format(ms) {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// Odliczanie do automatycznego wylogowania w prawym górnym rogu. Widać je tylko podczas
// bezczynności; pierwszy ruch myszą, dotyk albo klawisz je chowa. Osobny komponent, żeby co
// sekundę rysował się tylko ten napis, a nie cały nagłówek.
function IdleTimer() {
  const [left, setLeft] = useState(getIdleTimeLeft)

  useEffect(() => {
    const timer = setInterval(() => setLeft(getIdleTimeLeft()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (left === null) return null
  return (
    <p className={styles.timer} role="timer" data-soon={left <= WARN_MS}>
      Wylogowanie za {format(left)}
    </p>
  )
}

export default IdleTimer
