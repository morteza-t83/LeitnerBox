import type { Deck } from '../domain/Deck'
import { getDeckDataError } from '../domain/dataValidation'
import type { DeckData } from '../domain/dataValidation'
import { removeDecks } from './removeDecks'
import type { AppState } from './deckReducer'

export function getReplacements(existing: Deck[], incoming: Deck[]): Deck[] {
  const names = new Set(incoming.map(deck => deck.name))
  return existing.filter(deck => names.has(deck.name))
}

export function importDecks(
  state: AppState,
  data: DeckData,
  confirmedReplacements: Deck[],
): AppState {
  const replacements = getReplacements(state.decks, data.decks)
  const removedIds = new Set(replacements.map(deck => deck.id))
  if (replacements.length !== confirmedReplacements.length
      || replacements.some(deck => !confirmedReplacements.some(confirmed => confirmed.id === deck.id && confirmed.name === deck.name))) {
    throw new Error('The decks to replace have changed. Please confirm the import again.')
  }

  const remaining = removeDecks(state, removedIds)
  const decks = [...remaining.decks, ...data.decks]
  const flashcards = [...remaining.flashcards, ...data.flashcards]
  const conflict = getDeckDataError({ decks, flashcards })
  if (conflict) throw new Error(conflict)

  return { ...remaining, decks, flashcards }
}
