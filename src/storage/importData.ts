import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import { isDeck, isFlashcard } from '../domain/dataValidation'

export function parseImport(json: string): { decks: Deck[]; flashcards: Flashcard[] } {
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    throw new Error('Invalid JSON file.')
  }

  if (typeof value !== 'object' || value === null
      || !('decks' in value) || !Array.isArray(value.decks) || !value.decks.every(isDeck)
      || !('flashcards' in value) || !Array.isArray(value.flashcards) || !value.flashcards.every(isFlashcard)) {
    throw new Error('Invalid deck or flashcard data.')
  }

  const decks: Deck[] = value.decks
  const flashcards: Flashcard[] = value.flashcards
  if (new Set(decks.map(deck => deck.name)).size !== decks.length) {
    throw new Error('Import contains duplicate deck names.')
  }
  const deckIds = new Set(decks.map(deck => deck.id))
  if (deckIds.size !== decks.length) throw new Error('Duplicate deck ID in import.')
  if (new Set(flashcards.map(card => card.id)).size !== flashcards.length) {
    throw new Error('Duplicate flashcard ID in import.')
  }
  if (flashcards.some(card => !deckIds.has(card.deckId))) {
    throw new Error('Imported flashcard refers to a missing deck.')
  }
  return { decks, flashcards }
}
