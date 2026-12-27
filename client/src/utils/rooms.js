// Dopisek pod nazwą pokoju: piętro i opis, o ile administrator je podał ("" = nie ma czego pokazać).
export const describeRoom = ({ floor, description }) => [floor, description].filter(Boolean).join(' · ')
