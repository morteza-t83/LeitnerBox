import { deckReducer } from './deckReducer'
import type { AppState, DeckAction } from './deckReducer'
import { getRecordedSession, loadState, saveState } from '../storage/storage'
import type { StateStorage } from '../storage/storage'

export function readCurrentState(storage: StateStorage, previous: AppState) {
  const saved = loadState(storage)
  if (previous.studySession &&
      JSON.stringify(getRecordedSession(previous.studySession)) === JSON.stringify(saved.state.studySession)) {
    return { ...saved, state: { ...saved.state, studySession: previous.studySession, undoFloor: previous.undoFloor } }
  }
  return saved
}

export function commitChange(storage: StateStorage, state: AppState, action: DeckAction): AppState {
  const next = deckReducer(state, action)
  saveState(storage, next)
  return next
}
