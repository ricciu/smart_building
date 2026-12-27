import { useEffect } from 'react'

// Ile otwartych formularzy ma niezapisane zmiany (Ustawienia, konto). Zwykła zmienna modułu, bo
// czyta ją tylko przycisk "Wyloguj" w chwili kliknięcia, więc nic nie musi się przez nią rysować.
let dirtyForms = 0
export const hasUnsavedForms = () => dirtyForms > 0

export function useMarkUnsaved(dirty) {
  useEffect(() => {
    if (!dirty) return
    dirtyForms++
    return () => {
      dirtyForms--
    }
  }, [dirty])
}

// Pytanie przeglądarki przy odświeżeniu albo zamknięciu karty (treści nie da się ustawić).
export function useWarnOnUnload(dirty) {
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
}
