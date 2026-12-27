import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { useToast } from '../components/Toast/useToast'
import AlarmDialog from '../components/AlarmDialog/AlarmDialog'
import { getStatus, getAlertReasons, groupRooms } from '../utils/alerts'
import { getEdits } from '../utils/roomForm'
import { RoomsContext } from './useRooms'

const REFRESH_MS = 10000
const HIDDEN_REFRESH_MS = 60000 // karta w tle: rzadziej, tylko dla licznika alertów w tytule

// Porównuje aktualne pokoje ze stanem alertów z poprzedniego odświeżenia.
// `previous`: Map roomId -> Set kodów powodów, które były aktywne.
// Nowy alert = pokój, który wcześniej był "ok" (albo go nie było), albo nowy powód
// w pokoju, który już był w alercie. Oba przypadki sprowadzają się do tego samego:
// powód, którego kodu nie było wcześniej w zbiorze tego pokoju.
function detectNewAlerts(rooms, previous) {
  const current = new Map()
  const fresh = []
  for (const room of rooms) {
    if (getStatus(room) === 'ok') {
      current.set(room.id, new Set())
      continue
    }
    const reasons = getAlertReasons(room)
    const known = previous.get(room.id)
    current.set(room.id, new Set(reasons.map((reason) => reason.code)))
    for (const reason of reasons) {
      if (!known || !known.has(reason.code)) fresh.push({ room, reason })
    }
  }
  return { current, fresh }
}

// Jedyne miejsce w aplikacji, które odpytuje API o pokoje. Strony czytają dane z useRooms().
// Musi leżeć w AuthProvider (zna użytkownika), w Routerze (przycisk "Pokaż pomieszczenie"
// przechodzi na "/") i w ToastProvider (toasty o błędach i nowych alertach).
export function RoomsProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const userId = user?.id ?? null

  const [rooms, setRooms] = useState([])
  const [outside, setOutside] = useState(null)
  const [buildingName, setBuildingName] = useState('')
  const [floorOptions, setFloorOptions] = useState([]) // piętra do wyboru w Ustawieniach
  const [lastUpdated, setLastUpdated] = useState(null) // Date ostatniego udanego pobrania pokoi
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Niezapisane zmiany z formularzy pokoi: { [roomId]: pola }. Leżą tu, a nie w RoomDetail, żeby
  // przełączenie pokoju albo zamknięcie arkusza ich nie kasowało.
  const [drafts, setDrafts] = useState({})
  const [alarms, setAlarms] = useState([]) // kolejka alarmów czekających na okno

  // Wybrany pokój trzymamy tu, a nie w Dashboardzie. To najprostszy sposób, żeby okno
  // alarmu (renderowane poza stronami) mogło zaznaczyć pokój przed przejściem na "/":
  // wystarczy setSelectedRoomId + navigate('/'). Z navigate(state) trzeba by dodatkowo
  // reagować efektem na zmianę lokalizacji, gdy użytkownik już jest na "/".
  const [selectedRoomId, setSelectedRoomId] = useState(null)
  // Na telefonie i tablecie (poniżej 1100 px) pokój otwiera się w arkuszu, a nie w panelu obok
  // listy. Osobna flaga (a nie samo selectedRoomId), bo zaznaczenie istnieje też bez arkusza:
  // na szerokim ekranie pierwszy pokój jest zaznaczony domyślnie, a po wejściu na telefonie
  // nic nie ma się samo otwierać. Flagę ustawia kliknięcie kafelka na wąskim ekranie albo
  // showRoom (panel alertów, okno alarmu), które działają spoza Dashboardu.
  const [roomSheetOpen, setRoomSheetOpen] = useState(false)

  // Stan otwarcia panelu alertów też trzymamy tu, zamiast w osobnym kontekście UI: ten
  // provider i tak renderuje okno "Nowy alarm", które musi umieć otworzyć panel, a dzwonek
  // i panel czytają dane pokoi z tego samego miejsca. Jeden kontekst = jedno źródło prawdy.
  const [alertsOpen, setAlertsOpen] = useState(false)
  // Rośnie o 1 przy każdej serii nowych alertów; po zmianie dzwonek wie, że ma zapulsować.
  const [newAlertTick, setNewAlertTick] = useState(0)

  // Refy zamiast stanu: ich zmiana nie powoduje przerysowań.
  const latestRequest = useRef(0) // numer ostatniego zapytania; starsze odpowiedzi są odrzucane
  const knownAlerts = useRef(null) // Map z detectNewAlerts; null = brak stanu odniesienia
  const showRoomRef = useRef(null) // showRoom dla toastów; `load` nie może od niego zależeć (patrz niżej)
  const alarmSeq = useRef(0)

  const load = useCallback(() => {
    const ticket = ++latestRequest.current
    return Promise.all([api.getRooms(), api.getOutside()])
      .then(([roomsData, outsideData]) => {
        // wylogowanie, zapis pokoju albo nowsze odświeżenie unieważniło to zapytanie
        if (ticket !== latestRequest.current) return

        const previous = knownAlerts.current
        const { current, fresh } = detectNewAlerts(roomsData, previous ?? new Map())
        knownAlerts.current = current
        // Pierwsze pobranie po zalogowaniu to tylko stan odniesienia: istniejące
        // alerty nie wywołują monitu.
        if (previous) {
          const newAlarms = []
          for (const { room, reason } of fresh) {
            if (reason.level === 'alarm') {
              newAlarms.push({
                id: alarmSeq.current++,
                roomId: room.id,
                roomName: room.name,
                text: reason.text,
              })
            } else {
              toast.warning(`${room.name}: ${reason.text}`, {
                action: { label: 'Pokaż', onClick: () => showRoomRef.current(room.id) },
              })
            }
          }
          if (newAlarms.length > 0) setAlarms((queue) => [...queue, ...newAlarms])
          if (fresh.length > 0) setNewAlertTick((tick) => tick + 1)
        }

        setRooms(roomsData)
        // domyślnie wybrany jest pierwszy pokój na panelu
        setSelectedRoomId((id) => id ?? groupRooms(roomsData)[0]?.rooms[0].id ?? null)
        setOutside(outsideData)
        setLastUpdated(new Date())
        setError('')
        setLoading(false)
      })
      .catch((err) => {
        if (ticket !== latestRequest.current) return
        setError(err.message)
        setLoading(false) // o błędzie mówi stały pasek pod nagłówkiem (ConnectionBanner)
      })
  }, [toast])

  // Wylogowanie: unieważnia zapytania w locie i czyści dane, więc nic nie wycieka do
  // kolejnego konta, a następne pierwsze pobranie znów jest stanem odniesienia dla alertów.
  const reset = useCallback(() => {
    latestRequest.current++
    knownAlerts.current = null
    setRooms([])
    setDrafts({})
    setOutside(null)
    setBuildingName('')
    setLastUpdated(null)
    setLoading(true)
    setError('')
    setSelectedRoomId(null)
    setRoomSheetOpen(false)
    setAlarms([])
    setAlertsOpen(false)
    setNewAlertTick(0) // inaczej dzwonek po ponownym zalogowaniu od razu by zapulsował
  }, [])

  // Odpytywanie działa tylko dla zalogowanego użytkownika (na ekranie logowania userId
  // jest null). Cleanup zatrzymuje interwał i woła reset.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    load()
    // nazwa budynku zmienia się rzadko, więc pobieramy ją raz po zalogowaniu, nie co 10 s
    api
      .getBuilding()
      .then((data) => {
        if (cancelled) return
        setBuildingName(data.name)
        setFloorOptions(data.floors)
      })
      .catch(() => {}) // bez nazwy nagłówek po prostu jej nie pokazuje
    let lastLoad = Date.now()
    const refresh = () => {
      lastLoad = Date.now()
      load()
    }
    const timer = setInterval(() => {
      if (!document.hidden || Date.now() - lastLoad >= HIDDEN_REFRESH_MS) refresh()
    }, REFRESH_MS)
    // po powrocie do karty od razu świeże dane
    const handleVisible = () => {
      if (!document.hidden) refresh()
    }
    document.addEventListener('visibilitychange', handleVisible)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisible)
      reset()
    }
  }, [userId, load, reset])

  // Błąd leci dalej do wywołującego (Ustawienia pokazują go w toaście).
  const renameBuilding = useCallback(async (name) => {
    const data = await api.renameBuilding(name)
    setBuildingName(data.name)
    return data
  }, [])

  // Błąd leci dalej do wywołującego (RoomDetail pokazuje go w toaście).
  // `quiet`: alerty wynikające z tej zmiany są znane użytkownikowi (naprawa, jej cofnięcie albo
  // zapis potwierdzony mimo ostrzeżenia),
  // więc następne odświeżenie nie zgłasza ich jako nowych.
  const saveRoom = useCallback(async (id, changes, { quiet = false } = {}) => {
    const updated = await api.updateRoom(id, changes)
    // odpowiedź odświeżenia wysłanego przed zapisem miałaby jeszcze stary pokój
    latestRequest.current++
    if (quiet) {
      knownAlerts.current?.set(id, new Set(getAlertReasons(updated).map((reason) => reason.code)))
    }
    setRooms((prev) => prev.map((room) => (room.id === updated.id ? updated : room)))
    return updated
  }, [])

  // `update` dostaje dotychczasowe zmiany pokoju i zwraca nowe; wartości równe tym w budynku
  // przestają być zmianą.
  const updateDraft = useCallback((room, update) => {
    setDrafts((prev) => {
      const next = { ...prev, [room.id]: getEdits(room, update(prev[room.id] ?? {})) }
      if (Object.keys(next[room.id]).length === 0) delete next[room.id]
      return next
    })
  }, [])

  const alarm = alarms[0]
  const closeAlarm = useCallback(() => setAlarms((queue) => queue.slice(1)), [])
  const openRoomSheet = useCallback(() => setRoomSheetOpen(true), [])
  const closeRoomSheet = useCallback(() => setRoomSheetOpen(false), [])

  // Jedyny sposób na "pokaż ten pokój": używa go okno alarmu i panel alertów. Na szerokim
  // ekranie pokój trafia do panelu bocznego, na wąskim otwiera się arkusz (roomSheetOpen).
  const showRoom = useCallback(
    (roomId) => {
      setSelectedRoomId(roomId)
      setRoomSheetOpen(true)
      navigate('/')
    },
    [navigate]
  )
  // `navigate` zmienia się przy każdej zmianie adresu, więc gdyby `load` zależało od showRoom,
  // każde przejście między stronami czyściłoby dane i zaczynało odpytywanie od nowa.
  useEffect(() => {
    showRoomRef.current = showRoom
  }, [showRoom])
  const showAlarmRoom = useCallback(() => {
    showRoom(alarms[0].roomId)
    setAlarms((queue) => queue.slice(1))
  }, [alarms, showRoom])

  // Panel pokazuje wszystkie aktywne alerty, więc kolejka okien "Nowy alarm" jest przy nim
  // zbędna: czyścimy ją przy otwarciu i zamknięciu, a przy otwartym panelu okno się nie
  // renderuje (dwa okna modalne naraz psułyby focus i blokadę przewijania strony).
  const openAlerts = useCallback(() => {
    setAlarms([])
    setAlertsOpen(true)
  }, [])
  const closeAlerts = useCallback(() => {
    setAlertsOpen(false)
    setAlarms([])
  }, [])

  const value = useMemo(
    () => ({
      rooms,
      outside,
      buildingName,
      floorOptions,
      renameBuilding,
      lastUpdated,
      loading,
      error,
      reload: load,
      saveRoom,
      drafts,
      updateDraft,
      selectedRoomId,
      selectRoom: setSelectedRoomId,
      showRoom,
      roomSheetOpen,
      openRoomSheet,
      closeRoomSheet,
      alertsOpen,
      openAlerts,
      closeAlerts,
      newAlertTick,
    }),
    [
      rooms,
      outside,
      buildingName,
      floorOptions,
      renameBuilding,
      lastUpdated,
      loading,
      error,
      load,
      saveRoom,
      drafts,
      updateDraft,
      selectedRoomId,
      showRoom,
      roomSheetOpen,
      openRoomSheet,
      closeRoomSheet,
      alertsOpen,
      openAlerts,
      closeAlerts,
      newAlertTick,
    ]
  )

  return (
    <RoomsContext.Provider value={value}>
      {children}
      {alarm && !alertsOpen && (
        <AlarmDialog
          key={alarm.id}
          room={rooms.find((room) => room.id === alarm.roomId)}
          roomName={alarm.roomName}
          reason={alarm.text}
          pending={alarms.length - 1}
          onShow={showAlarmRoom}
          onShowAll={openAlerts}
          onClose={closeAlarm}
        />
      )}
    </RoomsContext.Provider>
  )
}
