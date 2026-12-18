import { expect, test } from 'vitest'
import type { Flashcard } from './Flashcard'
import { getExamCards, gradeExam } from './examRules'
import type { WrittenExam } from './WrittenExam'
import { deckReducer, initialState } from '../state/deckReducer'

const cards: Flashcard[] = [
  { id: 'one', deckId: 'deck', question: 'Q1', answer: 'First', boxNumber: 1, nextReviewAtMs: 0 },
  { id: 'two', deckId: 'deck', question: 'Q2', answer: 'Second', boxNumber: 4, nextReviewAtMs: 10000 },
  { id: 'three', deckId: 'other', question: 'Q3', answer: 'Third', boxNumber: 2, nextReviewAtMs: 100 },
]

test('a written exam includes every card in the selected deck regardless of review schedule', () => {
  expect(getExamCards(cards, 'deck').map(card => card.id)).toEqual(['one', 'two'])
  expect(getExamCards(cards, 'empty')).toEqual([])
})

const exam: WrittenExam = {
  id: 'exam', deckId: 'deck', flashcardIds: ['one', 'two'],
  answers: [
    { id: 'a1', flashcardId: 'one', studentAnswer: '  First\n' },
    { id: 'a2', flashcardId: 'two', studentAnswer: 'second' },
  ],
}

test('grades trimmed answers and reports questions, submitted answers and expected answers', () => {
  expect(gradeExam(cards, exam)).toEqual({
    correct: 1, incorrect: 1,
    answers: [
      { flashcardId: 'one', question: 'Q1', studentAnswer: '  First\n', expectedAnswer: 'First', correct: true },
      { flashcardId: 'two', question: 'Q2', studentAnswer: 'second', expectedAnswer: 'Second', correct: false },
    ],
  })
})

test('grading an unanswered question leaves the active study session and flashcard review state unchanged', () => {
  const started = deckReducer({ ...initialState, decks: [{ id: 'deck', name: 'Deck' }], flashcards: cards }, {
    type: 'start-study', id: 'study', deckId: 'deck', now: 0,
  })
  const before = structuredClone(started)
  const results = gradeExam(started.flashcards, { ...exam, answers: exam.answers.slice(0, 1) })
  expect(results.answers[1]).toMatchObject({ studentAnswer: '', correct: false })
  expect(started).toEqual(before)
})
