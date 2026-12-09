import { useId, useState } from 'react'
import { useTheme } from '../../Theme/useTheme'
import styles from './ThemeToggle.module.css'

// 8 promieni słońca co 45°
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315]

function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme()
  const [pulse, setPulse] = useState(0)
  const maskId = `theme-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const isDark = theme === 'dark'
  const label = isDark ? 'Włącz jasny motyw' : 'Włącz ciemny motyw'

  function handleClick(e) {
    const box = e.currentTarget.getBoundingClientRect()
    setPulse((n) => n + 1)
    // środek przycisku = punkt, z którego rozchodzi się nowy motyw
    toggleTheme({ x: box.left + box.width / 2, y: box.top + box.height / 2 })
  }

  return (
    <button
      type="button"
      className={`${styles.toggle} ${className}`}
      data-mode={theme}
      onClick={handleClick}
      aria-label={label}
      title={label}
    >
      {pulse > 0 && <span key={pulse} className={styles.ring} aria-hidden="true" />}

      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <defs>
          {/* "odgryzienie" tarczy robi z niej półksiężyc */}
          <mask id={maskId}>
            <rect width="24" height="24" fill="#fff" />
            <circle className={styles.bite} cx="12" cy="12" r="8" fill="#000" />
          </mask>
        </defs>

        <g className={styles.spin}>
          <g mask={`url(#${maskId})`}>
            <circle className={styles.body} cx="12" cy="12" r="9" />
          </g>
          <g className={styles.rays}>
            {RAYS.map((angle, i) => (
              <g key={angle} transform={`rotate(${angle} 12 12)`}>
                <line className={styles.ray} style={{ '--i': i }} x1="12" y1="2.5" x2="12" y2="4" />
              </g>
            ))}
          </g>
        </g>

        <circle className={styles.star} style={{ '--i': 0 }} cx="19.5" cy="5" r="1" />
        <circle className={styles.star} style={{ '--i': 1 }} cx="21" cy="10.5" r="0.7" />
        <circle className={styles.star} style={{ '--i': 2 }} cx="15" cy="3.2" r="0.6" />
      </svg>
    </button>
  )
}

export default ThemeToggle
