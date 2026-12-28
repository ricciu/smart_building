import { useRef, useState } from 'react'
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
import { HINT_KEY } from '../../utils/rooms'
import styles from './Dashboard.module.css'

// Od tej szerokości RoomDetail jest panelem obok listy; poniżej otwiera się w arkuszu.
// Musi zgadzać się z media query w Dashboard.module.css.
const WIDE_QUERY = '(min-width: 1100px)'

// Tyle pustych kafelków widać, zanim przyjdą dane.
const SKELETON_TILES = 8

// Podpowiedź o nazwach pokoi widać, dopóki wszystkie nazwy są domyślne i nikt nie kliknął "Ukryj".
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
    openAlerts,
    drafts,
    selectedRoomId,
    selectRoom,
    roomSheetOpen,
    openRoomSheet,
    closeRoomSheet,
  } = useRooms()
  const wide = useMediaQuery(WIDE_QUERY)
  const asideRef = useRef(null)
  const [hintDismissed, setHintDismissed] = useState(() => localStorage.getItem(HINT_KEY) === '1')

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
    ? rooms.reduce((sum, room) => sum + Number(room.temperature), 0) / rooms.length
    : null
  const showRenameHint =
    user.role === 'admin' &&
    !hintDismissed &&
    rooms.length > 0 &&
    rooms.every((room) => DEFAULT_ROOM_NAME.test(room.name))

  // Klawiaturą (detail 0) wybór pokoju przenosi od razu do sterowania, tak jak na telefonie arkusz;
  // inaczej trzeba by przejść Tabem przez wszystkie kafelki.
  function handleCardClick(e, roomId) {
    selectRoom(roomId)
    if (!wide) openRoomSheet()
    else if (e.detail === 0) asideRef.current?.focus()
  }

  // Błąd zapisu leci dalej do RoomDetail (toast), więc arkusz zamyka się tylko po sukcesie.
  async function handleSave(changes, options) {
    await saveRoom(selected.id, changes, options)
    if (!wide) closeRoomSheet()
  }

  return (
    <div>
      {wide && (
        <a
          href="#sterowanie"
          className={styles.skip}
          onClick={(e) => {
            e.preventDefault()
            asideRef.current?.focus()
          }}
        >
          Przejdź do sterowania pomieszczeniem
        </a>
      )}
      <Header />
      <div className={styles.content}>
        <main className={styles.main}>
          <div>
            <SummaryBar
              alertCount={lastUpdated ? alertRooms.length : null}
              level={alertRooms.some((room) => room.status === 'alarm') ? 'alarm' : 'warning'}
              onShowAlerts={openAlerts}
              outside={outside}
              avgTemp={avgTemp}
              lastUpdated={lastUpdated}
              onRefresh={reload}
            />
            {showRenameHint && <RenameHint onDismiss={dismissHint} />}
          </div>

          {loading && (
            <div role="status" aria-label="Ładowanie pomieszczeń" className={styles.rooms}>
              {Array.from({ length: SKELETON_TILES }, (_, index) => (
                <div key={index} className={styles.skeleton} />
              ))}
            </div>
          )}
          {/* dane są, tylko nie ma czego pokazać: najczęściej nowe konto bez przydzielonych pokoi */}
          {lastUpdated && rooms.length === 0 && (
            <div className={styles.empty}>
              <h2 className={styles.groupTitle}>
                {user.role === 'admin' ? 'Budynek nie ma pomieszczeń' : 'Nie masz jeszcze żadnych pomieszczeń'}
              </h2>
              {user.role !== 'admin' && <p>Poproś administratora, żeby dał Ci do nich dostęp.</p>}
            </div>
          )}

          {groups.map((group) => (
            <section key={group.key} aria-label={group.title}>
              <h2 className={styles.groupTitle}>{group.title}</h2>
              <div className={styles.rooms}>
                {group.rooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    {...room}
                    selected={room.id === highlightedId}
                    unsaved={Object.keys(getEdits(room, drafts[room.id])).length > 0}
                    onClick={(e) => handleCardClick(e, room.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </main>

        {wide && (
          <aside
            ref={asideRef}
            id="sterowanie"
            tabIndex={-1}
            className={styles.aside}
            aria-label="Sterowanie pomieszczeniem"
          >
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
