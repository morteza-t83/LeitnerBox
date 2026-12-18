import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import { isBoxNumber, isCardText, isValidFlashcardId } from '../domain/flashcardRules'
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

function isFlashcard(value: unknown): value is Flashcard {
  return typeof value === 'object' && value !== null
    && 'id' in value && isValidFlashcardId(value.id)
    && 'deckId' in value && isValidDeckId(value.deckId)
    && 'question' in value && isCardText(value.question)
    && 'answer' in value && isCardText(value.answer)
    && 'boxNumber' in value && isBoxNumber(value.boxNumber)
    && 'nextReviewAtMs' in value && typeof value.nextReviewAtMs === 'number'
    && Number.isFinite(value.nextReviewAtMs)
}

function parseAppState(value: unknown): AppState | null {
  if (typeof value !== 'object' || value === null || !('decks' in value)
      || !Array.isArray(value.decks) || !value.decks.every(isDeck)) return null
  const decks: Deck[] = value.decks
  const deckIds = new Set(decks.map(deck => deck.id))
  if (deckIds.size !== decks.length || new Set(decks.map(deck => deck.name)).size !== decks.length) return null
  if (!('flashcards' in value)) return { decks, flashcards: [] }
  if (!Array.isArray(value.flashcards) || !value.flashcards.every(isFlashcard)) return null
  const flashcards: Flashcard[] = value.flashcards
  if (new Set(flashcards.map(card => card.id)).size !== flashcards.length
      || flashcards.some(card => !deckIds.has(card.deckId))) return null
  return { decks, flashcards }
}

export function loadState(storage: StateStorage): { state: AppState; error: string | null } {
  try {
    const saved = storage.getItem(storageKey)
    if (saved === null) return { state: initialState, error: null }
    const value: unknown = JSON.parse(saved)
    const state = parseAppState(value)
    if (state) return { state, error: null }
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
