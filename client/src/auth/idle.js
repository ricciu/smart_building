import { useEffect, useRef } from 'react'

// Automatyczne wylogowanie po 30 minutach bez kliknięcia, klawisza, dotyku czy przewijania.
const IDLE_MS = 30 * 60 * 1000
const CHECK_MS = 1000 // tak często jak licznik w nagłówku, żeby wylogowanie nastąpiło przy 0:00
const COUNTDOWN_AFTER_MS = 10 * 1000 // po tylu sekundach bez ruchu pokazujemy odliczanie
const SAVE_MS = 5000 // nie zapisujemy przy każdym zdarzeniu
const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove']

export const IDLE_MESSAGE = 'Wylogowano po 30 minutach bezczynności. Zaloguj się ponownie.'

// Chwila ostatniej aktywności leży w localStorage, więc praca w jednej karcie podtrzymuje pozostałe,
// a czas liczy się także wtedy, gdy strona jest zamknięta albo komputer uśpiony.
const KEY = 'sb_last_activity'

const getLastActivity = () => Number(localStorage.getItem(KEY)) || 0
export const markActivity = () => localStorage.setItem(KEY, String(Date.now()))

// Brak zapisu (np. sesja sprzed tej funkcji) nie jest bezczynnością.
export function isIdle() {
  const last = getLastActivity()
  return last > 0 && Date.now() - last >= IDLE_MS
}

// Ile ms zostało do wylogowania; null, dopóki użytkownik jest aktywny.
export function getIdleTimeLeft() {
  const last = getLastActivity()
  const idle = Date.now() - last
  return last > 0 && idle >= COUNTDOWN_AFTER_MS ? Math.max(0, IDLE_MS - idle) : null
}

// Pilnuje bezczynności, dopóki `active` (ktoś jest zalogowany). Odświeżanie danych co 10 s
// w tle nie jest aktywnością użytkownika.
export function useIdleLogout(active, onIdle) {
  const latest = useRef(onIdle)
  useEffect(() => {
    latest.current = onIdle
  })

  useEffect(() => {
    if (!active) return
    if (getLastActivity() === 0) markActivity()

    const check = () => {
      if (isIdle()) latest.current()
    }
    // po wybudzeniu komputera pierwszy ruch myszą nie może "odświeżyć" sesji, która już wygasła
    const handleActivity = () => {
      if (isIdle()) latest.current()
      else if (Date.now() - getLastActivity() > SAVE_MS) markActivity()
    }

    const timer = setInterval(check, CHECK_MS)
    document.addEventListener('visibilitychange', check)
    for (const name of EVENTS) window.addEventListener(name, handleActivity, { passive: true })
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      for (const name of EVENTS) window.removeEventListener(name, handleActivity)
    }
  }, [active])
}
