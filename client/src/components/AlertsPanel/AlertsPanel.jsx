import { useMemo, useRef, useState } from 'react'
import Button from '../Button/Button'
import { useToast } from '../Toast/useToast'
import { useRooms } from '../../data/useRooms'
import { useModal } from '../../hooks/useModal'
import { getActiveAlerts, getConflictFix, groupAlerts } from '../../utils/alerts'
import { plural } from '../../utils/plural'
import styles from './AlertsPanel.module.css'

const STATUS_LABEL = { alarm: 'Alarm', warning: 'Uwaga' }

// Dzwonek jest w dwóch miejscach (pływający i w nagłówku), ale w danej chwili widoczny jest
// jeden z nich: to jemu oddajemy focus po zamknięciu panelu.
const findVisibleTrigger = () =>
  [...document.querySelectorAll('[data-alerts-trigger]')].find((el) => el.getClientRects().length > 0) ??
  null

// Panel jest montowany tylko wtedy, gdy ma być widoczny (jak AlarmDialog). Focus, Escape,
// blokada przewijania i zamykanie tłem to wspólne zachowanie okien modalnych (useModal);
// po zamknięciu focus wraca na dzwonek (a gdy ten jest akurat schowany pod innym oknem,
// tam, gdzie focus był przed otwarciem panelu).
function OpenPanel() {
  const { rooms, loading, error, reload, showRoom, closeAlerts, saveRoom } = useRooms()
  const toast = useToast()
  const alerts = useMemo(() => getActiveAlerts(rooms), [rooms])
  const groups = useMemo(() => groupAlerts(alerts), [alerts])
  const [fixingId, setFixingId] = useState(null) // pokój, w którym trwa szybka naprawa
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const overlayProps = useModal(panelRef, {
    onClose: closeAlerts,
    initialFocusRef: closeRef,
    returnFocus: findVisibleTrigger,
  })

  function handleShow(roomId) {
    closeAlerts()
    showRoom(roomId)
  }

  // Szybka naprawa zapisuje od razu (bez wchodzenia do pokoju i klikania "Zapisz").
  async function handleFix(room, fix) {
    setFixingId(room.id)
    try {
      await saveRoom(room.id, { devices: { [fix.device]: false } })
      toast.success(`${room.name}: ${fix.done}`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setFixingId(null)
    }
  }

  const fixButton = (room) => {
    const fix = getConflictFix(room)
    if (!fix) return null
    return (
      <Button
        variant="neutral"
        className={styles.fix}
        disabled={fixingId === room.id}
        onClick={() => handleFix(room, fix)}
      >
        {fixingId === room.id ? 'Zapisywanie…' : fix.label}
      </Button>
    )
  }

  return (
    <div className={styles.overlay} {...overlayProps}>
      <div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-label="Alerty">
        <div className={styles.head}>
          <div>
            <h2 className={styles.title}>Alerty</h2>
            {alerts.length > 0 && (
              <p className={styles.sub}>
                {alerts.length} {plural(alerts.length, 'pomieszczenie', 'pomieszczenia', 'pomieszczeń')} z
                alertami
              </p>
            )}
          </div>
          <div className={styles.headActions}>
            <Button variant="neutral" onClick={reload}>
              Odśwież
            </Button>
            <button
              ref={closeRef}
              type="button"
              className={styles.close}
              aria-label="Zamknij panel alertów"
              onClick={closeAlerts}
            >
              ×
            </button>
          </div>
        </div>

        <div className={styles.body}>
          {error && <p className={styles.error}>Nie udało się pobrać danych: {error}</p>}

          {loading ? (
            <p className={styles.sub}>Ładowanie…</p>
          ) : groups.length > 0 ? (
            <ul className={styles.list}>
              {groups.map((group) =>
                group.items.length === 1 ? (
                  // jedno pomieszczenie: pełna karta, cała klikalna (przycisk rozciągnięty przez ::after)
                  <li key={group.key} className={styles.item} data-status={group.status}>
                    <div className={styles.top}>
                      <p className={styles.name}>
                        {group.items[0].room.name}{' '}
                        <span className={styles.floor}>· {group.items[0].room.floor}</span>
                      </p>
                      <span className={styles.badge} data-status={group.status}>
                        {STATUS_LABEL[group.status]}
                      </span>
                    </div>
                    <ul className={styles.reasons}>
                      {group.items[0].reasons.map((reason) => (
                        <li key={reason.code}>{reason.text}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className={styles.show}
                      aria-label={`Pokaż pomieszczenie ${group.items[0].room.name}`}
                      onClick={() => handleShow(group.items[0].room.id)}
                    >
                      Pokaż pomieszczenie
                    </button>
                    {fixButton(group.items[0].room)}
                  </li>
                ) : (
                  // kilka pomieszczeń z tym samym problemem: jedna karta, pokoje jako lista
                  <li key={group.key} className={styles.group} data-status={group.status}>
                    <div className={styles.top}>
                      <p className={styles.name}>
                        {group.reasons.map((reason) => reason.label).join(' · ')}
                      </p>
                      <span className={styles.badge} data-status={group.status}>
                        {STATUS_LABEL[group.status]}
                      </span>
                    </div>
                    <p className={styles.sub}>
                      {group.items.length}{' '}
                      {plural(group.items.length, 'pomieszczenie', 'pomieszczenia', 'pomieszczeń')}
                    </p>
                    <ul className={styles.rooms}>
                      {group.items.map(({ room, reasons }) => {
                        const detail = reasons.map((reason) => reason.detail).filter(Boolean).join(', ')
                        return (
                          <li key={room.id} className={styles.roomRow}>
                            <button
                              type="button"
                              className={styles.roomShow}
                              aria-label={`Pokaż pomieszczenie ${room.name}`}
                              onClick={() => handleShow(room.id)}
                            >
                              <span>
                                {room.name} <span className={styles.floor}>· {room.floor}</span>
                              </span>
                              {detail && <span className={styles.detail}>{detail}</span>}
                            </button>
                            {fixButton(room)}
                          </li>
                        )
                      })}
                    </ul>
                  </li>
                )
              )}
            </ul>
          ) : (
            !error && (
              <div className={styles.empty}>
                <p className={styles.emptyTitle}>Brak aktywnych alertów</p>
                <p className={styles.sub}>
                  Panel odświeża się automatycznie, więc nowe alerty pojawią się tu same.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  )
}

function AlertsPanel() {
  const { alertsOpen } = useRooms()
  return alertsOpen ? <OpenPanel /> : null
}

export default AlertsPanel
