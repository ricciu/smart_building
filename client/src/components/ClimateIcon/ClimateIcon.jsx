// Znak przy linii o temperaturze. SVG zamiast znaków ↑ ▼ ✓: tych ostatnich nie ma w naszym foncie,
// więc przeglądarka brała je z innego i wiersze na sąsiednich kafelkach miały różną wysokość.
const SHAPES = {
  up: <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />,
  down: <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" />,
  check: <path d="m3 8.5 3.5 3.5L13 4.5" />,
  above: <path d="M8 5l4 6H4z" fill="currentColor" />,
  below: <path d="M8 11 4 5h8z" fill="currentColor" />,
}

function ClimateIcon({ name }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flex: 'none' }}
    >
      {SHAPES[name]}
    </svg>
  )
}

export default ClimateIcon
