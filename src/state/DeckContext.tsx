import { createContext, useContext, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { deckReducer } from './deckReducer'
import type { AppState, DeckAction } from './deckReducer'
import { commitChange } from './commitChange'
import { loadState } from '../storage/storage'
import type { StateStorage } from '../storage/storage'

interface DeckContextValue {
  state: AppState
  dispatch: (action: DeckAction) => string | null
}

const DeckContext = createContext<DeckContextValue | null>(null)

const browserStorage: StateStorage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

export function DeckProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(() => loadState(browserStorage))
  const [state, dispatch] = useReducer(deckReducer, loaded.state)
  const [loadError, setLoadError] = useState(loaded.error)
  const latest = useRef(loaded.state)

  function persist(action: DeckAction) {
    try {
      latest.current = commitChange(browserStorage, latest.current, action)
      dispatch(action)
      setLoadError(null)
      return null
    } catch (reason) {
      return reason instanceof Error ? reason.message : 'Could not save your deck.'
    }
  }

  return (
    <DeckContext.Provider value={{ state, dispatch: persist }}>
      {loadError && <p className="notice" role="alert">{loadError}</p>}
      {children}
    </DeckContext.Provider>
  )
}

export function useDecks() {
  const context = useContext(DeckContext)
  if (!context) throw new Error('DeckProvider is required.')
  return context
}
