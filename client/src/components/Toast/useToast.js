import { createContext, useContext } from 'react'

export const ToastContext = createContext(null)

// const toast = useToast()
// toast.info('tekst') · toast.success('tekst') · toast.warning('tekst') · toast.error('tekst')
// Opcje: { action: { label, onClick } } dodaje przycisk (np. "Cofnij"), a { key } sprawia, że kolejny toast z tym samym kluczem
// podmienia tekst poprzedniego (i zeruje jego licznik czasu), zamiast dokładać nowy.
export const useToast = () => useContext(ToastContext)
