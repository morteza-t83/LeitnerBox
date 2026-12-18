import { expect, test } from 'vitest'
import type { Flashcard } from './Flashcard'
import { getDeckCounts } from './flashcardRules'

test('counts only the selected deck and includes cards due exactly now', () => {
  const base: Flashcard = { id: 'a', deckId: 'one', question: 'Q', answer: 'A', boxNumber: 1, nextReviewAtMs: 1000 }
  const cards = [
    base,
    { ...base, id: 'b', nextReviewAtMs: 999 },
    { ...base, id: 'c', nextReviewAtMs: 1001 },
    { ...base, id: 'd', deckId: 'two' },
  ]
  expect(getDeckCounts(cards, 'one', 1000)).toEqual({ total: 3, due: 2 })
  expect(getDeckCounts(cards, 'one', 1001)).toEqual({ total: 3, due: 3 })
  expect(getDeckCounts(cards, 'empty', 1000)).toEqual({ total: 0, due: 0 })
})
