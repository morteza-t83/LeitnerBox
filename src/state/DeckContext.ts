import { createContext, useContext } from 'react'
import type { AppState, DeckAction } from './deckReducer'

interface DeckContextValue {
  state: AppState
  now: number
  dispatch: (action: DeckAction, onFinish?: (results: NonNullable<AppState['studyResults']>) => void) => string | null
}

export const DeckContext = createContext<DeckContextValue | null>(null)

export function useDecks() {
  const context = useContext(DeckContext)
  if (!context) throw new Error('DeckProvider is required.')
  return context
}
