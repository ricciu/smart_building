import Button from '../Button/Button'
import building from '../../assets/icons/building.svg'
import styles from './Header.module.css'
import { useAuth } from '../../auth/useAuth'
import { NavLink } from 'react-router-dom'
function Header({ onRefresh, onReset }) {
  const { user, logout } = useAuth()
  const linkClass = ({ isActive }) =>
    isActive ? `${styles.link} ${styles.active}` : styles.link

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <div className={styles.logo}>
          <img src={building} alt="" width="20" height="20" />
        </div>
        <div>
          <h1 className={styles.title}>Smart Building</h1>
          <p className={styles.subtitle}>Student 123 Building · 10 pomieszczeń</p>
        </div>
      </div>

      {user.role === 'admin' && (
        <nav className={styles.nav}>
          <NavLink to="/" end className={linkClass}>Panel</NavLink>
          <NavLink to="/household" className={linkClass}>Domownicy</NavLink>
          <NavLink to="/settings" className={linkClass}>Ustawienia</NavLink>
        </nav>
      )}

      <div className={styles.actions}>
        <span className={styles.who}>
          {user.displayName} · {user.role === 'admin' ? 'Administrator' : 'Użytkownik'}
        </span>
        {onRefresh && <Button onClick={onRefresh}>Odśwież dane</Button>}
        {onReset && <Button variant="neutral" onClick={onReset}>Reset</Button>}
        <Button variant="neutral" onClick={logout}>Wyloguj</Button>
      </div>
    </header>
  )
}

export default Header