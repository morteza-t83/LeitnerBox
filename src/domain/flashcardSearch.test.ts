import { expect, test } from 'vitest'
import type { Flashcard } from './Flashcard'
import { filterFlashcards } from './flashcardRules'

test('combines case-insensitive question and answer matching with review status across decks', () => {
  const base: Flashcard = { id: 'a', deckId: 'one', question: 'Capital of France?', answer: 'Paris', boxNumber: 1, nextReviewAtMs: 1000 }
  const cards = Object.freeze([
    Object.freeze(base),
    Object.freeze({ ...base, id: 'b', deckId: 'two', question: 'City?', answer: 'FRANCE', nextReviewAtMs: 1001 }),
    Object.freeze({ ...base, id: 'c', question: 'Capital of Spain?', answer: 'Madrid' }),
  ])
  const original = JSON.stringify(cards)
  expect(filterFlashcards(cards, 'fRaNcE', 'all', 1000).map(card => card.id)).toEqual(['a', 'b'])
  expect(filterFlashcards(cards, 'fRaNcE', 'due', 1000).map(card => card.id)).toEqual(['a'])
  expect(filterFlashcards(cards, 'fRaNcE', 'not-due', 1000).map(card => card.id)).toEqual(['b'])
  expect(filterFlashcards(cards, 'Madrid', 'not-due', 1000)).toEqual([])
  expect(filterFlashcards(cards, '', 'all', 1000)).toEqual(cards)
  expect(filterFlashcards(cards, '', 'due', 1001)).toEqual(cards)
  expect(JSON.stringify(cards)).toBe(original)
})

test('matches Unicode case variants and treats search punctuation literally', () => {
  const card: Flashcard = { id: 'a', deckId: 'one', question: 'ΟΣ', answer: 'a.b', boxNumber: 1, nextReviewAtMs: 1000 }
  expect(filterFlashcards([card], 'Σ', 'all', 1000)).toEqual([card])
  expect(filterFlashcards([card], 'a.b', 'all', 1000)).toEqual([card])
  expect(filterFlashcards([card], 'a*b', 'all', 1000)).toEqual([])
  expect(filterFlashcards([card], '[', 'all', 1000)).toEqual([])
})
