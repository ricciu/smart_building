import Button from '../Button/Button'
import building from '../../assets/icons/building.svg'
import styles from './Header.module.css'
import { useAuth } from '../../auth/useAuth'
import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
function Header({ onRefresh, onReset }) {
  const { user, logout } = useAuth()
  const linkClass = ({ isActive }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <header className={styles.header} data-open={menuOpen}>
      <div className={styles.brand}>
        <div className={styles.logo}>
          <img src={building} alt="" width="20" height="20" />
        </div>
        <div>
          <h1 className={styles.title}>Smart Building</h1>
          <p className={styles.subtitle}>Student 123 Building · 10 pomieszczeń</p>
        </div>
      </div>
      <nav id="main-nav" className={styles.nav} onClick={() => setMenuOpen(false)}>
  <NavLink to="/" end className={linkClass}>Panel</NavLink>
  <NavLink to="/alerts" className={linkClass}>Alerty</NavLink>
  {user.role === 'admin' && (
    <>
      <NavLink to="/household" className={linkClass}>Domownicy</NavLink>
      <NavLink to="/settings" className={linkClass}>Ustawienia</NavLink>
    </>
  )}
</nav>

      <div className={styles.actions}>
        <span className={styles.who}>
          {user.displayName} · {user.role === 'admin' ? 'Administrator' : 'Użytkownik'}
        </span>
        {onRefresh && <Button onClick={onRefresh}>Odśwież dane</Button>}
        {onReset && <Button variant="neutral" onClick={onReset}>Reset</Button>}
        <Button variant="neutral" onClick={logout}>Wyloguj</Button>
      </div>

      <div className={styles.tools}>
        <ThemeToggle />
        <button
          type="button"
          className={styles.burger}
          aria-label="Menu"
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}

export default Header