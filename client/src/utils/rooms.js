// Znacznik w localStorage: użytkownik ukrył podpowiedź o nazwach pokoi (panel).
export const HINT_KEY = 'sb_rename_hint_dismissed'

// Dopisek pod nazwą pokoju: piętro i opis, o ile administrator je podał ("" = nie ma czego pokazać).
export const describeRoom = ({ floor, description }) => [floor, description].filter(Boolean).join(' · ')
