import { useEffect, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { deckReducer } from './deckReducer'
import type { DeckAction } from './deckReducer'
import { DeckContext } from './DeckContext'
import { commitChange } from './commitChange'
import { loadState } from '../storage/storage'
import type { StateStorage } from '../storage/storage'

const browserStorage: StateStorage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

export function DeckProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(() => loadState(browserStorage))
  const [state, dispatch] = useReducer(deckReducer, loaded.state)
  const [loadError, setLoadError] = useState(loaded.error)
  const latest = useRef(loaded.state)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const timer = window.setInterval(refresh, 1000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  function persist(action: DeckAction) {
    try {
      latest.current = commitChange(browserStorage, latest.current, action)
      dispatch(action)
      setNow(Date.now())
      setLoadError(null)
      return null
    } catch (reason) {
      return reason instanceof Error ? reason.message : 'Could not save your changes.'
    }
  }

  return (
    <DeckContext.Provider value={{ state, now, dispatch: persist }}>
      {loadError && <p className="notice" role="alert">{loadError}</p>}
      {children}
    </DeckContext.Provider>
  )
}
