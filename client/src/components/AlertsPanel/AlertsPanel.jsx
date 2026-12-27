import { useMemo, useRef, useState } from 'react'
import Button from '../Button/Button'
import Disclosure from '../Disclosure/Disclosure'
import RemedyButtons from '../RemedyButtons/RemedyButtons'
import { useRooms } from '../../data/useRooms'
import { useModal } from '../../hooks/useModal'
import { getActiveAlerts, groupAlerts, TEMP_HIGH, TEMP_LOW, WINDOW_OPEN } from '../../utils/alerts'
import { plural } from '../../utils/plural'
import styles from './AlertsPanel.module.css'

const STATUS_LABEL = { alarm: 'Alarm', warning: 'Uwaga' }

// Focus po zamknięciu wraca na to, co otworzyło panel (dzwonek albo przycisk nad listą pokoi).
// Gdy tego elementu już nie ma (np. przycisk z okna alarmu), dostaje go dzwonek.
const getReturnTarget = (opener) =>
  opener?.isConnected && opener.matches('[data-alerts-trigger]')
    ? opener
    : document.querySelector('[data-alerts-trigger]')

// Panel jest montowany tylko wtedy, gdy ma być widoczny (jak AlarmDialog). Focus, Escape,
// blokada przewijania i zamykanie tłem to wspólne zachowanie okien modalnych (useModal);
// patrz też getReturnTarget.
function OpenPanel() {
  const { rooms, loading, error, reload, showRoom, closeAlerts } = useRooms()
  const alerts = useMemo(() => getActiveAlerts(rooms), [rooms])
  const groups = useMemo(() => groupAlerts(alerts), [alerts])
  const [opener] = useState(() => document.activeElement)
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const overlayProps = useModal(panelRef, {
    onClose: closeAlerts,
    initialFocusRef: closeRef,
    returnFocus: () => getReturnTarget(opener),
  })

  function handleShow(roomId) {
    closeAlerts()
    showRoom(roomId)
  }

  // naprawiony alert znika z listy razem z przyciskiem, więc focus przenosimy na stały element
  const focusClose = () => closeRef.current?.focus()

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
          {error && <p className={styles.error}>Nie udało się pobrać danych. {error}.</p>}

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
                        {group.items[0].room.floor && (
                          <span className={styles.floor}>· {group.items[0].room.floor}</span>
                        )}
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
                    <RemedyButtons room={group.items[0].room} onFixed={focusClose} />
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
                                {room.name}{' '}
                                {room.floor && <span className={styles.floor}>· {room.floor}</span>}
                              </span>
                              {detail && <span className={styles.detail}>{detail}</span>}
                            </button>
                            <RemedyButtons room={room} onFixed={focusClose} />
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

          <Disclosure summary="Kiedy pojawia się alert?">
            <ul>
              <li>
                <strong>Alarm:</strong> ogrzewanie i klimatyzacja działają jednocześnie.
              </li>
              <li>
                <strong>Uwaga:</strong> okno otwarte powyżej {WINDOW_OPEN}% przy włączonym ogrzewaniu
                lub klimatyzacji.
              </li>
              <li>
                <strong>Uwaga:</strong> temperatura powyżej {TEMP_HIGH}°C albo poniżej {TEMP_LOW}°C.
              </li>
            </ul>
          </Disclosure>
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
