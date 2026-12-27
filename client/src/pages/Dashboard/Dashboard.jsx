import { useState } from 'react'
import Header from '../../components/Header/Header'
import SummaryBar from '../../components/SummaryBar/SummaryBar'
import RoomCard from '../../components/RoomCard/RoomCard'
import RoomDetail from '../../components/RoomDetail/RoomDetail'
import BottomSheet from '../../components/BottomSheet/BottomSheet'
import RenameHint from '../../components/RenameHint/RenameHint'
import { useAuth } from '../../auth/useAuth'
import { useRooms } from '../../data/useRooms'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { getEdits } from '../../utils/roomForm'
import { groupRooms } from '../../utils/alerts'
import { plural } from '../../utils/plural'
import refreshIcon from '../../assets/icons/refresh.svg'
import styles from './Dashboard.module.css'

// Od tej szerokości RoomDetail jest panelem obok listy; poniżej otwiera się w arkuszu.
// Musi zgadzać się z media query w Dashboard.module.css.
const WIDE_QUERY = '(min-width: 1100px)'

// Podpowiedź o nazwach pokoi znika na stałe po kliknięciu "Ukryj".
const HINT_KEY = 'sb_rename_hint_dismissed'
const DEFAULT_ROOM_NAME = /^Pokój \d+$/

function Dashboard() {
  const { user } = useAuth()
  const {
    rooms,
    outside,
    lastUpdated,
    loading,
    reload,
    saveRoom,
    drafts,
    openAlerts,
    selectedRoomId,
    selectRoom,
    roomSheetOpen,
    openRoomSheet,
    closeRoomSheet,
  } = useRooms()
  const wide = useMediaQuery(WIDE_QUERY)
  const [refreshing, setRefreshing] = useState(false)
  const [hintDismissed, setHintDismissed] = useState(() => localStorage.getItem(HINT_KEY) === '1')

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await reload()
    } finally {
      setRefreshing(false)
    }
  }

  function dismissHint() {
    localStorage.setItem(HINT_KEY, '1')
    setHintDismissed(true)
  }

  const groups = groupRooms(rooms)
  // Wybrany pokój zniknął z listy: na szerokim ekranie pierwszy z listy,
  // na wąskim nic (arkusz ma się otworzyć dopiero po kliknięciu kafelka).
  const selected = rooms.find((room) => room.id === selectedRoomId) ?? (wide ? groups[0]?.rooms[0] : undefined)
  // pokój otwarty w arkuszu; na szerokim ekranie arkusza nie ma
  const sheetRoom = !wide && roomSheetOpen ? selected : undefined
  const highlightedId = wide ? selected?.id : sheetRoom?.id
  const alertRooms = rooms.filter((room) => room.status !== 'ok')
  const avgTemp = rooms.length
    ? (rooms.reduce((sum, room) => sum + Number(room.temperature), 0) / rooms.length).toFixed(1)
    : null
  const showRenameHint =
    user.role === 'admin' &&
    !hintDismissed &&
    rooms.length > 0 &&
    rooms.every((room) => DEFAULT_ROOM_NAME.test(room.name))

  function handleCardClick(roomId) {
    selectRoom(roomId)
    if (!wide) openRoomSheet()
  }

  // Błąd zapisu leci dalej do RoomDetail (toast), więc arkusz zamyka się tylko po sukcesie.
  async function handleSave(changes) {
    await saveRoom(selected.id, changes)
    if (!wide) closeRoomSheet()
  }

  return (
    <div>
      <Header />
      <div className={styles.content}>
        <main className={styles.main}>
          <SummaryBar
            alertCount={lastUpdated ? alertRooms.length : null}
            level={
              alertRooms.length === 0
                ? 'none'
                : alertRooms.some((room) => room.status === 'alarm')
                  ? 'alarm'
                  : 'warning'
            }
            outside={outside}
            avgTemp={avgTemp}
            onShowAlerts={openAlerts}
          />

          <section>
            <div className={styles.sectionHead}>
              <div className={styles.sectionTitleRow}>
                <div>
                  <h2 className={styles.sectionTitle}>
                    {user.role === 'admin' ? 'Pomieszczenia' : 'Moje pomieszczenia'}
                  </h2>
                  {lastUpdated && (
                    <p className={styles.sectionSub}>
                      {rooms.length} {plural(rooms.length, 'pomieszczenie', 'pomieszczenia', 'pomieszczeń')}.
                      Kafelki pokazują tylko włączone urządzenia.
                    </p>
                  )}
                </div>
                {/* dane i tak odświeżają się same co 10 s; przycisk jest tylko "na życzenie" */}
                <div className={styles.refresh}>
                  {lastUpdated && (
                    <span className={styles.updated}>
                      <span className={styles.updatedLabel}>Zaktualizowano </span>
                      {lastUpdated.toLocaleTimeString('pl-PL')}
                    </span>
                  )}
                  <button
                    type="button"
                    className={styles.refreshButton}
                    data-busy={refreshing}
                    aria-label="Odśwież dane"
                    title="Odśwież dane"
                    onClick={handleRefresh}
                  >
                    <img src={refreshIcon} alt="" width="20" height="20" className={styles.refreshIcon} />
                  </button>
                </div>
              </div>
              {showRenameHint && <RenameHint onDismiss={dismissHint} />}
            </div>

            {loading && <p className={styles.sectionSub}>Ładowanie pomieszczeń…</p>}

            {groups.map((group) => (
              <section key={group.key} className={styles.group} aria-label={group.title}>
                <h3 className={styles.groupTitle}>{group.title}</h3>
                <div className={styles.rooms}>
                  {group.rooms.map((room) => (
                    <RoomCard
                      key={room.id}
                      {...room}
                      selected={room.id === highlightedId}
                      showFloor={group.key === 'attention'}
                      unsaved={Object.keys(getEdits(room, drafts[room.id])).length > 0}
                      onClick={() => handleCardClick(room.id)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </section>
        </main>

        {wide && (
          <aside className={styles.aside} aria-label="Sterowanie pomieszczeniem">
            {selected && <RoomDetail key={selected.id} room={selected} onSave={handleSave} />}
          </aside>
        )}
      </div>

      {sheetRoom && (
        <BottomSheet
          title={sheetRoom.name}
          onClose={closeRoomSheet}
          // po zamknięciu focus wraca na kafelek tego pokoju, niezależnie od tego, skąd arkusz otwarto
          returnFocus={() => document.querySelector(`[data-room-id="${sheetRoom.id}"]`)}
        >
          <RoomDetail key={sheetRoom.id} room={sheetRoom} embedded onSave={handleSave} />
        </BottomSheet>
      )}
    </div>
  )
}

export default Dashboard
