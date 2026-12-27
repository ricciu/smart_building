import { useState } from 'react'
import { useToast } from '../components/Toast/useToast'
import { useRooms } from '../data/useRooms'
import { DEVICE_FIELDS } from '../utils/roomForm'

// Szybka naprawa alertu: zapisuje od razu i daje "Cofnij" w toaście, zamiast pytać o potwierdzenie.
// Niezapisane zmiany w formularzu pokoju zostają, poza polami naprawianego urządzenia.
export function useRemedy() {
  const { saveRoom, updateDraft } = useRooms()
  const toast = useToast()
  const [busy, setBusy] = useState(null) // urządzenie, którego naprawa właśnie się zapisuje

  async function undo(room, remedy) {
    try {
      await saveRoom(room.id, remedy.undo, { quiet: true })
      toast.success(`${room.name}: cofnięto zmianę`)
    } catch (err) {
      toast.error(`${room.name}: nie udało się cofnąć zmiany. ${err.message}`)
    }
  }

  // Zwraca true po udanym zapisie.
  async function apply(room, remedy) {
    setBusy(remedy.device)
    try {
      const updated = await saveRoom(room.id, remedy.changes, { quiet: true })
      updateDraft(updated, (draft) => {
        const rest = { ...draft }
        for (const field of DEVICE_FIELDS[remedy.device]) delete rest[field]
        return rest
      })
      toast.success(`${room.name}: ${remedy.done}`, {
        action: { label: 'Cofnij', onClick: () => undo(room, remedy) },
      })
      return true
    } catch (err) {
      toast.error(`${room.name}: ${err.message}`)
      return false
    } finally {
      setBusy(null)
    }
  }

  return { busy, apply }
}
