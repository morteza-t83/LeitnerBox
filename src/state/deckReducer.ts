import type { Deck } from '../domain/Deck'
import { isValidDeckId, isValidDeckName } from '../domain/deckRules'

export interface AppState {
  decks: Deck[]
}

export const initialState: AppState = { decks: [] }

export type DeckAction =
  | { type: 'create'; id: string; name: string }
  | { type: 'rename'; id: string; name: string }

export function deckReducer(state: AppState, action: DeckAction): AppState {
  const name = action.name.trim()
  const existing = state.decks.find(deck => deck.id === action.id)
  if (action.type === 'create' && existing) throw new Error('Deck ID already exists.')
  if (action.type === 'rename' && !existing) throw new Error('Deck not found.')
  if (!isValidDeckId(action.id)) throw new Error('Invalid deck ID.')
  if (!isValidDeckName(name)) throw new Error('Enter a deck name.')
  if (state.decks.some(deck => deck.id !== action.id && deck.name === name)) {
    throw new Error('A deck with that name already exists.')
  }

  return {
    ...state,
    decks: action.type === 'create'
      ? [...state.decks, { id: action.id, name }]
      : state.decks.map(deck => deck.id === action.id ? { ...deck, name } : deck),
  }
}
