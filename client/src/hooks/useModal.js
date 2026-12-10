import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'

// Blokada przewijania strony liczy zagnieżdżenia: okno alarmu może wyskoczyć nad otwartym
// arkuszem pokoju. Dopiero zamknięcie ostatniego okna przywraca stan sprzed pierwszego,
// niezależnie od kolejności zamykania (dwie osobne blokady mogłyby zostawić stronę zablokowaną).
let scrollLocks = 0
let bodyBefore = null

function lockScroll() {
  if (scrollLocks++ === 0) {
    const { body, documentElement } = document
    bodyBefore = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    const scrollbar = window.innerWidth - documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px` // bez skoku układu
  }
  return () => {
    if (--scrollLocks === 0) {
      document.body.style.overflow = bodyBefore.overflow
      document.body.style.paddingRight = bodyBefore.paddingRight
    }
  }
}

// Okno jest "na wierzchu", gdy jest ostatnim z [aria-modal="true"] w drzewie DOM. Kolejność
// w DOM pokrywa się z ważnością: arkusz (w stronie) < panel alertów < okno alarmu.
function isTopmost(container) {
  const modals = document.querySelectorAll('[aria-modal="true"]')
  return modals[modals.length - 1] === container
}

// Wspólne zachowanie okien modalnych (okno alarmu, panel alertów, arkusz pokoju). Okno jest
// montowane tylko wtedy, gdy ma być widoczne, więc focus i blokada żyją w efektach montowania.
//  - focus po otwarciu: `initialFocusRef` albo pierwszy element do focusu w oknie,
//  - focus po zamknięciu: `returnFocus()` (element lub null), a gdy się nie uda, element,
//    który miał focus przed otwarciem,
//  - Escape i krążenie Tab tylko w oknie na wierzchu,
//  - blokada przewijania strony pod spodem.
// Zwraca propsy tła (`onMouseDown`, `onClick`): tło zamyka okno tylko, gdy kliknięcie
// zaczęło się i skończyło na tle (zaznaczanie tekstu w oknie i puszczenie myszy poza nim
// nie zamyka okna).
export function useModal(containerRef, { onClose, initialFocusRef, returnFocus }) {
  const latest = useRef({ onClose, returnFocus })
  const pressedOnBackdrop = useRef(false)

  // najnowsze wywołania zwrotne bez ponownego zakładania efektów przy każdym renderze
  useEffect(() => {
    latest.current = { onClose, returnFocus }
  })

  useEffect(() => {
    const previous = document.activeElement
    const unlock = lockScroll()
    const first = initialFocusRef?.current ?? containerRef.current.querySelector(FOCUSABLE)
    first?.focus()
    return () => {
      unlock()
      const target = latest.current.returnFocus?.()
      target?.focus()
      if (document.activeElement !== target && previous instanceof HTMLElement && previous.isConnected) {
        previous.focus()
      }
    }
  }, [containerRef, initialFocusRef])

  useEffect(() => {
    function handleKeyDown(e) {
      const container = containerRef.current
      if (!container || !isTopmost(container)) return
      if (e.key === 'Escape') {
        latest.current.onClose()
        return
      }
      if (e.key !== 'Tab') return
      const items = container.querySelectorAll(FOCUSABLE)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (!container.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [containerRef])

  return {
    onMouseDown: (e) => {
      pressedOnBackdrop.current = e.target === e.currentTarget
    },
    onClick: (e) => {
      if (pressedOnBackdrop.current && e.target === e.currentTarget) latest.current.onClose()
    },
  }
}
