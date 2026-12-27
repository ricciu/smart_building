import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Button from '../Button/Button'
import { api } from '../../api/client'
import { useModal } from '../../hooks/useModal'
import { useToast } from '../Toast/useToast'
import styles from './PasswordDialog.module.css'

const FIELDS = [
  { name: 'current', label: 'Obecne hasło', autoComplete: 'current-password' },
  { name: 'next', label: 'Nowe hasło (min. 6 znaków)', autoComplete: 'new-password', minLength: 6 },
  { name: 'repeat', label: 'Powtórz nowe hasło', autoComplete: 'new-password' },
]

// Zmiana własnego hasła, dostępna dla każdego zalogowanego. Portal do <body>, bo przyklejony
// nagłówek ma własny kontekst warstw.
function PasswordDialog({ onClose }) {
  const uid = useId()
  const toast = useToast()
  const dialogRef = useRef(null)
  const [values, setValues] = useState({ current: '', next: '', repeat: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const overlayProps = useModal(dialogRef, {
    onClose: () => {
      if (!busy) onClose()
    },
  })

  async function handleSubmit(e) {
    e.preventDefault()
    if (values.next !== values.repeat) {
      setError('Nowe hasła nie są takie same.')
      return
    }
    setError('')
    setBusy(true)
    try {
      await api.changePassword(values.current, values.next)
      toast.success('Zmieniono hasło')
      onClose()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return createPortal(
    <div className={styles.overlay} {...overlayProps}>
      <form
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        onSubmit={handleSubmit}
      >
        <h2 id={`${uid}-title`} className={styles.title}>
          Zmień hasło
        </h2>
        {FIELDS.map(({ name, label, ...props }) => (
          <label key={name} className={styles.field}>
            {label}
            <input
              type="password"
              required
              value={values[name]}
              onChange={(e) => setValues({ ...values, [name]: e.target.value })}
              {...props}
            />
          </label>
        ))}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <Button type="button" variant="neutral" disabled={busy} onClick={onClose}>
            Anuluj
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Zapisywanie…' : 'Zmień hasło'}
          </Button>
        </div>
      </form>
    </div>,
    document.body
  )
}

export default PasswordDialog
