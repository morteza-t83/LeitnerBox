import type { Deck } from './Deck'
import type { Flashcard } from './Flashcard'
import { isBoxNumber, isCardText, isValidFlashcardId } from './flashcardRules'
import { isValidDeckId, isValidDeckName } from './deckRules'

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
    && 'nextReviewAtMs' in value && isFiniteNumber(value.nextReviewAtMs)
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}


