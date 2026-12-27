import ConfirmDialog from '../ConfirmDialog/ConfirmDialog'

// Wspólne pytanie przed utratą niezapisanych zmian.
function DiscardDialog({ onDiscard, onStay }) {
  return (
    <ConfirmDialog
      title="Odrzucić niezapisane zmiany?"
      confirmLabel="Odrzuć zmiany"
      cancelLabel="Wróć do edycji"
      danger
      onConfirm={onDiscard}
      onCancel={onStay}
    >
      <p>Zmiany, których nie zapisano, zostaną utracone.</p>
    </ConfirmDialog>
  )
}

export default DiscardDialog
