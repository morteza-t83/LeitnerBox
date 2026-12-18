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

export type ReviewStatusFilter = 'all' | 'due' | 'not-due'

export function filterFlashcards(cards: readonly Flashcard[], query: string, status: ReviewStatusFilter, now: number) {
  const search = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'iu')
  return cards.filter(card => {
    const matchesText = search.test(card.question) || search.test(card.answer)
    const matchesStatus = status === 'all' || isDue(card, now) === (status === 'due')
    return matchesText && matchesStatus
  })
}
