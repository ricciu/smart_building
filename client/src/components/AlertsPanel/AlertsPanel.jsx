import { useMemo, useRef } from 'react'
import Button from '../Button/Button'
import { useRooms } from '../../data/useRooms'
import { useModal } from '../../hooks/useModal'
import { getActiveAlerts } from '../../utils/alerts'
import styles from './AlertsPanel.module.css'

// Panel jest montowany tylko wtedy, gdy ma być widoczny (jak AlarmDialog). Focus, Escape,
// blokada przewijania i zamykanie tłem to wspólne zachowanie okien modalnych (useModal);
// po zamknięciu focus wraca na dzwonek (a gdy ten jest akurat schowany pod innym oknem,
// tam, gdzie focus był przed otwarciem panelu).
function OpenPanel({ returnFocusRef }) {
  const { rooms, loading, error, reload, showRoom, closeAlerts } = useRooms()
  const alerts = useMemo(() => getActiveAlerts(rooms), [rooms])
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const overlayProps = useModal(panelRef, {
    onClose: closeAlerts,
    initialFocusRef: closeRef,
    returnFocus: () => returnFocusRef.current,
  })

  function handleShow(roomId) {
    closeAlerts()
    showRoom(roomId)
  }

  return (
    <div className={styles.overlay} {...overlayProps}>
      <div ref={panelRef} className={styles.panel} role="dialog" aria-modal="true" aria-label="Alerty">
        <div className={styles.head}>
          <div>
            <h2 className={styles.title}>Alerty</h2>
            {alerts.length > 0 && <p className={styles.sub}>Aktywne: {alerts.length}</p>}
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
          ) : alerts.length > 0 ? (
            <ul className={styles.list}>
              {alerts.map(({ room, reasons }) => (
                <li key={room.id} className={styles.item} data-status={room.status}>
                  <div className={styles.top}>
                    <p className={styles.name}>
                      {room.name} <span className={styles.floor}>· {room.floor}</span>
                    </p>
                    <span className={styles.badge} data-status={room.status}>
                      {room.status === 'alarm' ? 'Alarm' : 'Ostrzeżenie'}
                    </span>
                  </div>
                  <ul className={styles.reasons}>
                    {reasons.map((reason) => (
                      <li key={reason.code}>{reason.text}</li>
                    ))}
                  </ul>
                  {/* przycisk rozciąga się na całą kartę (::after), więc klikalny jest cały wpis */}
                  <button
                    type="button"
                    className={styles.show}
                    aria-label={`Pokaż pomieszczenie ${room.name}`}
                    onClick={() => handleShow(room.id)}
                  >
                    Pokaż pomieszczenie
                  </button>
                </li>
              ))}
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

function AlertsPanel({ returnFocusRef }) {
  const { alertsOpen } = useRooms()
  return alertsOpen ? <OpenPanel returnFocusRef={returnFocusRef} /> : null
}

export default AlertsPanel
