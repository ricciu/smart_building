import styles from './Toggle.module.css'

function Toggle({ checked, onChange, label, disabled }) {  return (
    <label className={styles.toggle}>
            <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={styles.track} />
    </label>
  )
}

export default Toggle