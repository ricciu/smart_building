import styles from './Disclosure.module.css'

// Rozwijane wyjaśnienie ze strzałką, która pokazuje, że da się je otworzyć.
function Disclosure({ summary, children }) {
  return (
    <details className={styles.details}>
      <summary>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 3 5 5-5 5" />
        </svg>
        {summary}
      </summary>
      {children}
    </details>
  )
}

export default Disclosure
