import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import type { AppState } from './deckReducer'

export function getReplacements(existing: Deck[], incoming: Deck[]): Deck[] {
  const names = new Set(incoming.map(deck => deck.name))
  return existing.filter(deck => names.has(deck.name))
}

export function importDecks(
  state: AppState,
  data: { decks: Deck[]; flashcards: Flashcard[] },
  confirmedReplacementIds: string[],
): AppState {
  const replacements = getReplacements(state.decks, data.decks)
  const removedIds = new Set(replacements.map(deck => deck.id))
  if (removedIds.size !== confirmedReplacementIds.length || confirmedReplacementIds.some(id => !removedIds.has(id))) {
    throw new Error('The decks to replace have changed. Please confirm the import again.')
  }

  const decks = [...state.decks.filter(deck => !removedIds.has(deck.id)), ...data.decks]
  const flashcards = [...state.flashcards.filter(card => !removedIds.has(card.deckId)), ...data.flashcards]
  if (new Set(decks.map(deck => deck.id)).size !== decks.length) {
    throw new Error('Import conflicts with an existing deck ID.')
  }
  if (new Set(flashcards.map(card => card.id)).size !== flashcards.length) {
    throw new Error('Import conflicts with an existing flashcard ID.')
  }

  return {
    ...state, decks, flashcards,
    ...(state.studySession && removedIds.has(state.studySession.deckId) ? { studySession: null } : {}),
  }
}
