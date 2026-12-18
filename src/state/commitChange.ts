import { deckReducer } from './deckReducer'
import type { AppState, DeckAction } from './deckReducer'
import { saveState } from '../storage/storage'
import type { StateStorage } from '../storage/storage'

export function commitChange(storage: StateStorage, state: AppState, action: DeckAction): AppState {
  const next = deckReducer(state, action)
  saveState(storage, next)
  return next
}
