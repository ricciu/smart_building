import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import Button from '../Button/Button'
import AlertsButton from '../AlertsButton/AlertsButton'
import ConnectionBanner from '../ConnectionBanner/ConnectionBanner'
import DiscardDialog from '../UnsavedGuard/DiscardDialog'
import PasswordDialog from '../PasswordDialog/PasswordDialog'
import IdleTimer from '../IdleTimer/IdleTimer'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
import building from '../../assets/icons/building.svg'
import { useAuth } from '../../auth/useAuth'
import { useRooms } from '../../data/useRooms'
import { hasUnsavedForms, useWarnOnUnload } from '../../hooks/useUnsaved'
import { getEdits } from '../../utils/roomForm'
import styles from './Header.module.css'

const ROLE_LABEL = { admin: 'Administrator', user: 'Użytkownik' }

function Header() {
  const { user, logout } = useAuth()
  const { buildingName, rooms, drafts } = useRooms()
  const [menuOpen, setMenuOpen] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const headerRef = useRef(null)
  const burgerRef = useRef(null)

  // niezapisane zmiany w formularzach pokoi; są w kontekście, więc giną dopiero przy wylogowaniu
  // albo odświeżeniu strony
  const roomsDirty = rooms.some((room) => Object.keys(getEdits(room, drafts[room.id])).length > 0)
  useWarnOnUnload(roomsDirty)

  function handleLogout() {
    if (roomsDirty || hasUnsavedForms()) setConfirmLogout(true)
    else logout()
  }

  const roleLabel = ROLE_LABEL[user.role] ?? ROLE_LABEL.user
  // konto o nazwie "Administrator" nie musi być podpisane rolą "Administrator" drugi raz
  const who =
    user.displayName.trim().toLowerCase() === roleLabel.toLowerCase()
      ? roleLabel
      : `${user.displayName} · ${roleLabel}`

  const linkClass = ({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link)

  // Menu na telefonie zamyka Escape (z powrotem na przycisk menu) i kliknięcie poza nagłówkiem.
  useEffect(() => {
    if (!menuOpen) return
    function onKeyDown(e) {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      burgerRef.current?.focus()
    }
    function onPointerDown(e) {
      if (!headerRef.current?.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen])

  return (
    <>
      <header ref={headerRef} className={styles.header} data-open={menuOpen}>
        <Link to="/" className={styles.brand} title="Panel główny" onClick={() => setMenuOpen(false)}>
          <div className={styles.logo}>
            <img src={building} alt="" width="20" height="20" />
          </div>
          <div className={styles.brandText}>
            <h1 className={styles.title}>Smart Building</h1>
            {buildingName && <p className={styles.subtitle}>{buildingName}</p>}
          </div>
        </Link>

        {/* na komputerze menu jest "przezroczyste" (display: contents), na telefonie i tablecie to rozwijany panel */}
        <div id="header-menu" className={styles.menu}>
          <nav className={styles.nav} aria-label="Główna nawigacja" onClick={() => setMenuOpen(false)}>
            <NavLink to="/" end className={linkClass}>
              Panel
            </NavLink>
            {user.role === 'admin' && (
              <>
                <NavLink to="/household" className={linkClass}>
                  Użytkownicy
                </NavLink>
                <NavLink to="/settings" className={linkClass}>
                  Ustawienia
                </NavLink>
              </>
            )}
          </nav>

          <div className={styles.account}>
            <div className={styles.person}>
              <span className={styles.who}>{who}</span>
              <button
                type="button"
                className={styles.password}
                onClick={() => {
                  setMenuOpen(false)
                  setChangingPassword(true)
                }}
              >
                Zmień hasło
              </button>
            </div>
            <Button variant="neutral" onClick={handleLogout}>
              Wyloguj
            </Button>
          </div>

          {/* motyw na telefonie i tablecie mieszka w menu; na komputerze jest przycisk w .tools */}
          <div className={styles.menuTheme}>
            <span>Motyw</span>
            <ThemeToggle />
          </div>
        </div>

        <div className={styles.tools}>
          <AlertsButton />
          <ThemeToggle className={styles.themeDesktop} />
          <button
            ref={burgerRef}
            type="button"
            className={styles.burger}
            aria-label={menuOpen ? 'Zamknij menu' : 'Otwórz menu'}
            aria-expanded={menuOpen}
            aria-controls="header-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>

        <IdleTimer />
      </header>
      <ConnectionBanner />
      {changingPassword && <PasswordDialog onClose={() => setChangingPassword(false)} />}
      {confirmLogout && (
        <DiscardDialog onDiscard={logout} onStay={() => setConfirmLogout(false)} />
      )}
    </>
  )
}

export default Header
