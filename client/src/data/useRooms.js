import { createContext, useContext } from 'react'

export const RoomsContext = createContext(null)

export const useRooms = () => useContext(RoomsContext)
