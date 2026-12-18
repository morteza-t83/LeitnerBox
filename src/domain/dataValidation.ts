import type { Deck } from './Deck'
import type { Flashcard } from './Flashcard'
import { isBoxNumber, isCardText, isValidFlashcardId } from './flashcardRules'
import { isValidDeckId, isValidDeckName } from './deckRules'
import { hasValidClozeMetadata, hasValidClozeGroups } from './clozeRules'

export function isDeck(value: unknown): value is Deck {
  return typeof value === 'object' && value !== null
    && 'id' in value && isValidDeckId(value.id)
    && 'name' in value && isValidDeckName(value.name)
}

export function isFlashcard(value: unknown): value is Flashcard {
  return typeof value === 'object' && value !== null
    && 'id' in value && isValidFlashcardId(value.id)
    && 'deckId' in value && isValidDeckId(value.deckId)
    && 'question' in value && isCardText(value.question)
    && 'answer' in value && isCardText(value.answer)
    && 'boxNumber' in value && isBoxNumber(value.boxNumber)
    && 'nextReviewAtMs' in value && isReviewTime(value.nextReviewAtMs)
    && hasValidClozeMetadata(value)
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isReviewTime(value: unknown): value is number {
  return isFiniteNumber(value) && Math.abs(value) <= 8.64e15
}

export interface DeckData {
  decks: Deck[]
  flashcards: Flashcard[]
}

export function getDeckDataError({ decks, flashcards }: DeckData): string | null {
  const deckIds = new Set(decks.map(deck => deck.id))
  if (deckIds.size !== decks.length) return 'Duplicate deck ID.'
  if (new Set(decks.map(deck => deck.name)).size !== decks.length) return 'Duplicate deck name.'
  if (new Set(flashcards.map(card => card.id)).size !== flashcards.length) return 'Duplicate flashcard ID.'
  if (flashcards.some(card => !deckIds.has(card.deckId))) return 'Flashcard refers to a missing deck.'
  if (!hasValidClozeGroups(flashcards)) return 'Invalid cloze card group.'
  return null
}
