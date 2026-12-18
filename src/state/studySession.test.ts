import { expect, test } from 'vitest'
import { deckReducer, initialState } from './deckReducer'
import type { AppState } from './deckReducer'
import { getStudyCounts } from '../domain/studyRules'

const state: AppState = {
  ...initialState,
  decks: [{ id: 'deck', name: 'French' }, { id: 'other', name: 'German' }],
  flashcards: [
    { id: 'second', deckId: 'deck', question: 'Q2', answer: 'A2', boxNumber: 1, nextReviewAtMs: 200 },
    { id: 'first', deckId: 'deck', question: 'Q1', answer: 'A1', boxNumber: 2, nextReviewAtMs: 100 },
    { id: 'later', deckId: 'deck', question: 'Q3', answer: 'A3', boxNumber: 1, nextReviewAtMs: 301 },
    { id: 'other', deckId: 'other', question: 'Q4', answer: 'A4', boxNumber: 1, nextReviewAtMs: 0 },
  ],
}
const start = { type: 'start-study', id: 'session', deckId: 'deck', now: 300 } as const

test('starts one regular session with only the ordered cards due at its start', () => {
  const started = deckReducer(state, start)
  expect(started.studySession).toMatchObject({ mode: 'regular', flashcardIds: ['first', 'second'], answerHistory: [] })
  expect(() => deckReducer(started, { ...start, deckId: 'other' })).toThrow()
  expect(() => deckReducer(state, { ...start, now: 99 })).toThrow()
})

test('grades only the current card using the setting at submission and retains the original queue', () => {
  const started = deckReducer(state, start)
  const enabled = deckReducer(started, { type: 'set-test-mode', testMode: true })
  const grade = { type: 'record-answer', sessionId: 'session', flashcardId: 'first', outcome: 'correct', now: 400 } as const
  const graded = deckReducer(enabled, grade)
  expect(graded.flashcards.find(card => card.id === 'first')).toMatchObject({ boxNumber: 3, nextReviewAtMs: 240400 })
  expect(graded.studySession).toMatchObject({ flashcardIds: ['first', 'second'], answerHistory: [{
    flashcardId: 'first', outcome: 'correct', previousBox: 2, nextBox: 3,
    previousNextReviewAtMs: 100, nextReviewAtMs: 240400,
  }] })
  expect(() => deckReducer(graded, grade)).toThrow()
  expect(graded.flashcards.find(card => card.id === 'later')).toEqual(state.flashcards[2])
  const finished = deckReducer(graded, { ...grade, flashcardId: 'second', outcome: 'incorrect' })
  expect(finished.studySession).toBeNull()
  expect(finished.flashcards[0]).toMatchObject({ boxNumber: 1, nextReviewAtMs: 60400 })
})

test('natural completion includes the last answer in the results and frees the session slot', () => {
  const started = deckReducer(state, start)
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'session', flashcardId: 'first', outcome: 'correct', now: 400 })
  const finished = deckReducer(graded, { type: 'record-answer', sessionId: 'session', flashcardId: 'second', outcome: 'incorrect', now: 2300 })
  expect(finished.studyResults).toEqual({ correct: 1, incorrect: 1, successPercentage: 50, durationMs: 2000, boxesChanged: 1 })
  expect(finished.studySession).toBeNull()
  expect(deckReducer(finished, { ...start, id: 'new', deckId: 'other' }).studyResults).toBeUndefined()
})

test('early exit reports only answered cards and preserves unanswered cards', () => {
  const started = deckReducer(state, start)
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'session', flashcardId: 'first', outcome: 'correct', now: 400 })
  const finished = deckReducer(graded, { type: 'end-study', sessionId: 'session', now: 1300 })
  expect(finished.studyResults).toEqual({ correct: 1, incorrect: 0, successPercentage: 100, durationMs: 1000, boxesChanged: 1 })
  expect(finished.studySession).toBeNull()
  expect(finished.flashcards[0]).toEqual(state.flashcards[0])
  expect(deckReducer(finished, { ...start, id: 'new' }).studySession?.flashcardIds).toEqual(['second'])
})

test('ending before answering gives zero counts and percentage', () => {
  const finished = deckReducer(deckReducer(state, start), { type: 'end-study', sessionId: 'session', now: 300 })
  expect(finished.studyResults).toEqual({ correct: 0, incorrect: 0, successPercentage: 0, durationMs: 0, boxesChanged: 0 })
  expect(finished.flashcards).toEqual(state.flashcards)
})

test('timed sessions expire at the deadline and record only one answer per card', () => {
  const started = deckReducer(state, { ...start, mode: 'timed' })
  expect(started.studySession?.mode).toBe('timed')
  const grade = { type: 'record-answer', sessionId: 'session', flashcardId: 'first', outcome: 'correct', now: 15300, deadline: 15300 } as const
  const graded = deckReducer(started, grade)
  expect(graded.studySession?.answerHistory[0]).toMatchObject({ outcome: 'timeout', previousBox: 2, nextBox: 1 })
  expect(graded.flashcards.find(card => card.id === 'first')).toMatchObject({ boxNumber: 1, nextReviewAtMs: 86415300 })
  expect(() => deckReducer(graded, grade)).toThrow()
  const finished = deckReducer(graded, { ...grade, flashcardId: 'second', now: 30299, deadline: 30300 })
  expect(finished.studyResults).toMatchObject({ correct: 1, incorrect: 1, boxesChanged: 2, timeouts: 1 })
  expect(() => deckReducer(finished, grade)).toThrow()
})

test('ending timed study at expiry records the expired card and leaves remaining cards unchanged', () => {
  const started = deckReducer(state, { ...start, mode: 'timed' })
  const ended = deckReducer(started, { type: 'end-study', sessionId: 'session', flashcardId: 'first', deadline: 15300, now: 15300 })
  expect(ended.studyResults).toMatchObject({ correct: 0, incorrect: 1, timeouts: 1 })
  expect(ended.studySession).toBeNull()
  expect(ended.flashcards[0]).toEqual(state.flashcards[0])
})

test('undo restores the latest regular answer and redo reapplies its original review schedule', () => {
  const started = deckReducer(state, start)
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'session', flashcardId: 'first', outcome: 'correct', now: 400 })
  const undone = deckReducer(graded, { type: 'undo-answer', sessionId: 'session', flashcardId: 'second' })
  expect(undone.flashcards).toEqual(started.flashcards)
  expect(undone.studySession?.undoNumber).toBe(1)
  expect(undone.studySession && getStudyCounts(undone.studySession)).toEqual({ total: 2, correct: 0, incorrect: 0 })
  const redone = deckReducer(undone, { type: 'redo-answer', sessionId: 'session', flashcardId: 'first' })
  expect(redone.flashcards).toEqual(graded.flashcards)
  expect(redone.studySession).toEqual(graded.studySession)
  expect(redone.studySession && getStudyCounts(redone.studySession)).toEqual({ total: 2, correct: 1, incorrect: 0 })
})

test('new answers discard redo; timed and ended sessions reject history changes', () => {
  const grade = { type: 'record-answer', sessionId: 'session', flashcardId: 'first', outcome: 'correct', now: 400 } as const
  const undo = { type: 'undo-answer', sessionId: 'session', flashcardId: 'second' } as const
  const redo = { type: 'redo-answer', sessionId: 'session', flashcardId: 'first' } as const
  const started = deckReducer(state, start)
  const graded = deckReducer(started, grade)
  const undone = deckReducer(graded, undo)
  const changed = deckReducer(undone, { ...grade, outcome: 'incorrect' })
  expect(changed.studySession?.answerHistory).toHaveLength(1)
  expect(changed.studySession?.answerHistory[0].outcome).toBe('incorrect')
  expect(() => deckReducer(changed, { ...redo, flashcardId: 'second' })).toThrow()
  const timed = deckReducer(deckReducer(state, { ...start, mode: 'timed' }), { ...grade, deadline: 15300 })
  expect(() => deckReducer(timed, undo)).toThrow()
  expect(() => deckReducer(timed, { ...redo, flashcardId: 'second' })).toThrow()
  const ended = deckReducer(undone, { type: 'end-study', sessionId: 'session', now: 500 })
  expect(ended.studyResults).toMatchObject({ correct: 0, incorrect: 0, boxesChanged: 0 })
  expect(() => deckReducer(ended, redo)).toThrow()
})
