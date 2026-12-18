import type { Flashcard } from './Flashcard'
import type { BoxNumber } from './BoxNumber'

export function isValidFlashcardId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function isBoxNumber(value: unknown): value is BoxNumber {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5
}

export function isCardText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function getDeckCounts(cards: Flashcard[], deckId: string, now: number) {
  const deckCards = cards.filter(card => card.deckId === deckId)
  return {
    total: deckCards.length,
    due: deckCards.filter(card => isDue(card, now)).length,
  }
}

export function isDue(card: Flashcard, now: number) {
  return card.nextReviewAtMs <= now
}
