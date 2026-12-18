import { expect, test } from 'vitest'
import { deckReducer, initialState } from './deckReducer'

const state = deckReducer(initialState, { type: 'create', id: 'deck', name: 'Science' })
const add = { type: 'add-cloze', id: 'cloze', deckId: 'deck', sourceText: 'The [[Earth]] orbits the [[Sun]].', now: 1000 } as const

test('creates an immediately due card for each blank and grades them independently', () => {
  const created = deckReducer(state, add)
  expect(created.flashcards).toMatchObject([
    { question: 'The ____ orbits the Sun.', answer: 'Earth', boxNumber: 1, nextReviewAtMs: 1000 },
    { question: 'The Earth orbits the ____.', answer: 'Sun', boxNumber: 1, nextReviewAtMs: 1000 },
  ])
  const [first, second] = created.flashcards
  expect(first.id).not.toBe(second.id)
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  expect(started.studySession?.flashcardIds).toEqual([first.id, second.id])
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: first.id, outcome: 'correct', now: 2000 })
  expect(graded.flashcards[0]).toMatchObject({ boxNumber: 2, nextReviewAtMs: 172802000 })
  expect(graded.flashcards[1]).toEqual(second)
})

test.each(['No blanks', '[[valid]] and [[unclosed', '[[ ]]', '[[outer [[inner]]', '[[valid]] ]]'])('rejects invalid cloze text %j atomically', sourceText => {
  expect(() => deckReducer(state, { ...add, sourceText })).toThrow()
  expect(state.flashcards).toEqual([])
})

test('editing one generated card as a regular flashcard removes its source metadata', () => {
  const created = deckReducer(state, add)
  const [first, second] = created.flashcards
  const edited = deckReducer(created, { type: 'edit-card', id: first.id, question: 'New question', answer: 'New answer' })
  expect(edited.flashcards[0]).toEqual({ id: first.id, deckId: 'deck', question: 'New question', answer: 'New answer', boxNumber: 1, nextReviewAtMs: 1000 })
  expect(edited.flashcards[1]).toEqual(second)
})
