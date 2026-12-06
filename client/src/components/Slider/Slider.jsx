import { useId } from 'react'
import styles from './Slider.module.css'

function Slider({ label, value, onChange, unit = '%', disabled }) {  const id = useId()
  return (
    <div className={styles.slider}>
      <div className={styles.top}>
        <label htmlFor={id}>{label}</label>
        <span>
          {value}
          {unit}
        </span>
      </div>
            <input
        id={id}
        type="range"
        min="0"
        max="100"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

export default Slider