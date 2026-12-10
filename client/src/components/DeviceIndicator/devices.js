import light from '../../assets/icons/light.svg'
import blinds from '../../assets/icons/blinds.svg'
import radiator from '../../assets/icons/radiator.svg'
import ac from '../../assets/icons/ac.svg'
import windowIcon from '../../assets/icons/window.svg'

// `label` to pełna nazwa (podpowiedź po najechaniu), `shortLabel` mieści się w plakietce kafelka.
export const DEVICES = {
  light: { icon: light, label: 'Światło', shortLabel: 'Światło' },
  blinds: { icon: blinds, label: 'Rolety odsłonięte', shortLabel: 'Rolety' },
  heating: { icon: radiator, label: 'Ogrzewanie', shortLabel: 'Ogrzewanie' },
  ac: { icon: ac, label: 'Klimatyzacja', shortLabel: 'Klimatyzacja' },
  window: { icon: windowIcon, label: 'Otwarte okno', shortLabel: 'Okno' },
}