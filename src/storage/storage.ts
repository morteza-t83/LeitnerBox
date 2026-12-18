import type { Deck } from '../domain/Deck'
import { isValidDeckId, isValidDeckName } from '../domain/deckRules'
import type { AppState } from '../state/deckReducer'
import { initialState } from '../state/deckReducer'

export const storageKey = 'leitner-box'
export type StateStorage = Pick<Storage, 'getItem' | 'setItem'>

function isDeck(value: unknown): value is Deck {
  return typeof value === 'object' && value !== null
    && 'id' in value && isValidDeckId(value.id)
    && 'name' in value && isValidDeckName(value.name)
}

function isAppState(value: unknown): value is AppState {
  if (typeof value !== 'object' || value === null || !('decks' in value)
      || !Array.isArray(value.decks) || !value.decks.every(isDeck)) return false
  const decks: Deck[] = value.decks
  return new Set(decks.map(deck => deck.id)).size === decks.length
    && new Set(decks.map(deck => deck.name)).size === decks.length
}

export function loadState(storage: StateStorage): { state: AppState; error: string | null } {
  try {
    const saved = storage.getItem(storageKey)
    if (saved === null) return { state: initialState, error: null }
    const value: unknown = JSON.parse(saved)
    if (isAppState(value)) return { state: value, error: null }
  } catch {
    // Invalid JSON and an unavailable storage area both use the same recovery path.
  }

  return { state: initialState, error: 'Saved data could not be loaded. You can start with an empty deck list.' }
}

export function saveState(storage: StateStorage, state: AppState): void {
  try {
    storage.setItem(storageKey, JSON.stringify(state))
  } catch {
    throw new Error('Could not save your changes. Please try again.')
  }
}
