import styles from './Slider.module.css'

// Sam suwak 0–100. Nazwę i wartość widać w wierszu nad nim, więc tu są tylko dla czytnika ekranu.
function Slider({ label, value, valueText = `${value}%`, onChange, disabled }) {
  return (
    <input
      className={styles.slider}
      type="range"
      min="0"
      max="100"
      value={value}
      disabled={disabled}
      aria-label={label}
      aria-valuetext={valueText}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  )
}

export default Slider
