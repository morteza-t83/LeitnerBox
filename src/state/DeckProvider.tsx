import { useEffect, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppState, DeckAction } from './deckReducer'
import { DeckContext } from './DeckContext'
import { commitChange } from './commitChange'
import { getRecordedSession, loadState, storageKey } from '../storage/storage'
import type { StateStorage } from '../storage/storage'

const browserStorage: StateStorage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

export function DeckProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(() => loadState(browserStorage))
  const [state, publish] = useReducer((_previous: AppState, next: AppState) => next, loaded.state)
  const latest = useRef(loaded.state)
  const [loadError, setLoadError] = useState(loaded.error)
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

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea !== window.localStorage || (event.key !== storageKey && event.key !== null)) return
      const saved = loadState(browserStorage)
      latest.current = saved.state
      publish(saved.state)
      setLoadError(saved.error)
      setNow(Date.now())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function persist(action: DeckAction, onFinish?: (results: NonNullable<AppState['studyResults']>) => void) {
    try {
      const saved = loadState(browserStorage)
      if (saved.error && !loadError) throw new Error(saved.error)
      const previous = latest.current
      const sameSession = previous.studySession &&
        JSON.stringify(getRecordedSession(previous.studySession)) === JSON.stringify(saved.state.studySession)
      const current = sameSession ? { ...saved.state, studySession: previous.studySession, undoFloor: previous.undoFloor } : saved.state
      const { studyResults, ...next } = commitChange(browserStorage, current, action)
      latest.current = next
      publish(next)
      if (studyResults) onFinish?.(studyResults)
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
