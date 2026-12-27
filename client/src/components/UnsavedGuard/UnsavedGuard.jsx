import { useBlocker } from 'react-router-dom'
import { useMarkUnsaved, useWarnOnUnload } from '../../hooks/useUnsaved'
import DiscardDialog from './DiscardDialog'

// Strona z formularzem renderuje <UnsavedGuard when={są zmiany} />. Przejście na inną stronę (menu,
// logo, "Wstecz" w przeglądarce, "Pokaż" przy alercie) czeka wtedy na decyzję użytkownika.
function UnsavedGuard({ when }) {
  useMarkUnsaved(when)
  useWarnOnUnload(when)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname
  )

  if (blocker.state !== 'blocked') return null
  return <DiscardDialog onDiscard={() => blocker.proceed()} onStay={() => blocker.reset()} />
}

export default UnsavedGuard
