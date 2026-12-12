import styles from './Button.module.css'

// `className` jest dopisywane do bazowego stylu (nie zastępuje go), np. do ustawienia marginesu.
function Button({ variant = 'primary', className = '', children, ...props }) {
  return (
    <button className={`${styles.button} ${className}`.trim()} data-variant={variant} {...props}>
      {children}
    </button>
  )
}

export default Button
