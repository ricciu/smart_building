import { useCallback, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import { ThemeContext } from './theme-context'

const STORAGE_KEY = 'sb_theme'
const REVEAL_MS = 650

function initialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(STORAGE_KEY, theme)
  }, [theme])

  // origin = { x, y } w pikselach okna; stąd rozchodzi się animacja
  const toggleTheme = useCallback((origin) => {
    const root = document.documentElement
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'

    if (prefersReducedMotion()) {
      setTheme(next)
      return
    }

    // brak View Transitions (np. starszy Firefox): zwykłe płynne przejście kolorów
    if (!document.startViewTransition) {
      root.classList.add('theme-fade')
      setTheme(next)
      setTimeout(() => root.classList.remove('theme-fade'), 400)
      return
    }

    const x = origin?.x ?? window.innerWidth / 2
    const y = origin?.y ?? 0
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    const transition = document.startViewTransition(() => {
      // musi być zrobione synchronicznie, żeby przeglądarka zrobiła zrzut "po"
      flushSync(() => setTheme(next))
      root.dataset.theme = next
    })

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: REVEAL_MS,
            easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      })
      .catch(() => {}) // przejście pominięte (np. szybkie podwójne kliknięcie)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>
  )
}
