import Button from '../Button/Button'
import building from '../../assets/icons/building.svg'
import styles from './Header.module.css'

function Header() {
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
      <div className={styles.actions}>
        <Button>Odśwież dane</Button>
        <Button variant="neutral">Reset</Button>
      </div>
    </header>
  )
}

export default Header