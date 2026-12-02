import styles from './StatCard.module.css'

function StatCard({ icon, label, value }) {
  return (
    <div className={styles.card}>
      <div className={styles.iconBox}>
        <img className={styles.icon} src={icon} alt="" />
      </div>
      <div>
        <p className={styles.label}>{label}</p>
        <p className={styles.value}>{value}</p>
      </div>
    </div>
  )
}

export default StatCard