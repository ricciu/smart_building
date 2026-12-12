// Polska odmiana liczebnika: 1 pomieszczenie, 2–4 pomieszczenia, 5+ pomieszczeń
// (z wyjątkiem 12–14, 112–114…, które też mają formę "pomieszczeń").
export function plural(count, one, few, many) {
  if (count === 1) return one
  const lastTwo = count % 100
  const last = count % 10
  return last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? few : many
}
