import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import { getDeckDataError, isDeck, isFlashcard } from '../domain/dataValidation'

import type { DeckData } from '../domain/dataValidation'

export function parseImport(json: string): DeckData {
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
  const error = getDeckDataError({ decks, flashcards })
  if (error) throw new Error(error)
  return { decks, flashcards }
}
