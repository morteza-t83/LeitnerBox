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

test('editing a cloze source retains matching cards and replaces changed blanks', () => {
  const created = deckReducer(state, add)
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: created.flashcards[0].id, outcome: 'correct', now: 2000 })
  const finished = deckReducer(graded, { type: 'end-study', sessionId: 'study', now: 3000 })
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: '[[Moon]] circles the [[Earth]] near [[Mars]].', now: 4000 })
  expect(edited.flashcards).toMatchObject([
    { answer: 'Moon', boxNumber: 1, nextReviewAtMs: 4000 },
    { id: created.flashcards[0].id, answer: 'Earth', question: 'Moon circles the ____ near Mars.', boxNumber: 2, nextReviewAtMs: 172802000 },
    { answer: 'Mars', boxNumber: 1, nextReviewAtMs: 4000 },
  ])
  expect(edited.flashcards.some(card => card.id === created.flashcards[1].id)).toBe(false)
})

test('surrounding text changes preserve duplicate blanks independently', () => {
  const created = deckReducer(state, { ...add, sourceText: '[[same]] then [[same]]' })
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: created.flashcards[0].id, outcome: 'correct', now: 2000 })
  const edited = deckReducer(graded, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'First [[same]], second [[same]].', now: 4000 })
  expect(edited.flashcards).toMatchObject([
    { id: created.flashcards[0].id, question: 'First ____, second same.', boxNumber: 2, nextReviewAtMs: 172802000 },
    { id: created.flashcards[1].id, question: 'First same, second ____.', boxNumber: 1, nextReviewAtMs: 1000 },
  ])
  expect(edited.studySession).toEqual(graded.studySession)
  expect(() => deckReducer(edited, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: '[[different]]', now: 5000 })).toThrow('Finish your study session')
  expect(() => deckReducer(edited, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: '[[unclosed', now: 5000 })).toThrow()
})

test('changing the first of two identical blanks preserves the second card', () => {
  const created = deckReducer(state, { ...add, sourceText: 'First [[same]], second [[same]].' })
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: created.flashcards[0].id, outcome: 'correct', now: 2000 })
  const finished = deckReducer(graded, { type: 'record-answer', sessionId: 'study', flashcardId: created.flashcards[1].id, outcome: 'correct', now: 3000 })
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'First [[new]], second [[same]].', now: 4000 })
  expect(edited.flashcards).toMatchObject([
    { answer: 'new', boxNumber: 1, nextReviewAtMs: 4000 },
    { id: created.flashcards[1].id, answer: 'same', boxNumber: 2, nextReviewAtMs: 172803000 },
  ])
})

test('editing a retained blank does not recreate a previously removed card', () => {
  const created = deckReducer(state, add)
  const removed = deckReducer(created, { type: 'remove-card', id: created.flashcards[0].id })
  const edited = deckReducer(removed, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'Our [[Earth]] circles the [[Sun]].', now: 4000 })
  expect(edited.flashcards).toMatchObject([{ id: created.flashcards[1].id, answer: 'Sun', nextReviewAtMs: 1000 }])
})

test('changing both blank locations replaces both cards even when an old answer is reused', () => {
  const created = deckReducer(state, add)
  const [earth, sun] = created.flashcards
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: earth.id, outcome: 'correct', now: 2000 })
  const finished = deckReducer(graded, { type: 'record-answer', sessionId: 'study', flashcardId: sun.id, outcome: 'correct', now: 3000 })
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'The [[Moon]] orbits the [[Earth]].', now: 4000 })
  expect(edited.flashcards).toMatchObject([
    { answer: 'Moon', question: 'The ____ orbits the Earth.', boxNumber: 1, nextReviewAtMs: 4000 },
    { answer: 'Earth', question: 'The Moon orbits the ____.', boxNumber: 1, nextReviewAtMs: 4000 },
  ])
  expect(edited.flashcards.every(card => card.id !== earth.id && card.id !== sun.id)).toBe(true)
})

test('inserting and removing a blank before retained occurrences preserves their schedules', () => {
  const created = deckReducer(state, { ...add, sourceText: 'List: [[Earth]], [[Sun]].' })
  const [earth, sun] = created.flashcards
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: earth.id, outcome: 'correct', now: 2000 })
  const finished = deckReducer(graded, { type: 'record-answer', sessionId: 'study', flashcardId: sun.id, outcome: 'correct', now: 3000 })
  const inserted = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'List: [[Moon]], [[Earth]], [[Sun]].', now: 4000 })
  expect(inserted.flashcards).toMatchObject([
    { answer: 'Moon', boxNumber: 1, nextReviewAtMs: 4000 },
    { id: earth.id, answer: 'Earth', boxNumber: 2, nextReviewAtMs: 172802000 },
    { id: sun.id, answer: 'Sun', boxNumber: 2, nextReviewAtMs: 172803000 },
  ])
  const removed = deckReducer(inserted, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'List: [[Earth]], [[Sun]].', now: 5000 })
  expect(removed.flashcards).toEqual(finished.flashcards)
})

test('changing only surrounding text does not swap repeated blank identities', () => {
  const created = deckReducer(state, { ...add, sourceText: 'A [[same]] B [[same]] C' })
  const [first, second] = created.flashcards
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = deckReducer(started, { type: 'record-answer', sessionId: 'study', flashcardId: first.id, outcome: 'correct', now: 2000 })
  const finished = deckReducer(graded, { type: 'record-answer', sessionId: 'study', flashcardId: second.id, outcome: 'correct', now: 3000 })
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: ' B [[same]] C[[same]] D', now: 4000 })
  expect(edited.flashcards).toMatchObject([
    { id: first.id, nextReviewAtMs: 172802000 },
    { id: second.id, nextReviewAtMs: 172803000 },
  ])
})

test('removing the first blank and adding a last blank in one edit preserves shifted cards', () => {
  const created = deckReducer(state, { ...add, sourceText: 'First [[A]]. Second [[B]]. Third [[C]].' })
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const finished = created.flashcards.reduce((current, card, index) => deckReducer(current, {
    type: 'record-answer', sessionId: 'study', flashcardId: card.id, outcome: 'correct', now: 2000 + index * 1000,
  }), started)
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck',
    sourceText: 'Second [[B]]. Third [[C]]. Fourth [[D]].', now: 5000 })

  expect(edited.flashcards).toMatchObject([
    { id: created.flashcards[1].id, answer: 'B', boxNumber: 2, nextReviewAtMs: 172803000 },
    { id: created.flashcards[2].id, answer: 'C', boxNumber: 2, nextReviewAtMs: 172804000 },
    { answer: 'D', boxNumber: 1, nextReviewAtMs: 5000 },
  ])
  expect(edited.flashcards.some(card => card.id === created.flashcards[0].id)).toBe(false)
  expect(created.flashcards.some(card => card.id === edited.flashcards[2].id)).toBe(false)
})

test('a shifted duplicate answer retains the card belonging to its unchanged neighboring text', () => {
  const created = deckReducer(state, { ...add, sourceText: 'First [[same]]. Second [[same]]. Third [[C]].' })
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const finished = created.flashcards.reduce((current, card, index) => deckReducer(current, {
    type: 'record-answer', sessionId: 'study', flashcardId: card.id, outcome: 'correct', now: 2000 + index * 1000,
  }), started)
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck',
    sourceText: 'Second [[same]]. Third [[C]]. Fourth [[D]].', now: 5000 })

  expect(edited.flashcards).toMatchObject([
    { id: created.flashcards[1].id, answer: 'same', boxNumber: 2, nextReviewAtMs: 172803000 },
    { id: created.flashcards[2].id, answer: 'C', boxNumber: 2, nextReviewAtMs: 172804000 },
    { answer: 'D', boxNumber: 1, nextReviewAtMs: 5000 },
  ])
})

test.each([
  {
    previousSource: 'The [[Earth]] orbits the [[Sun]].',
    nextSource: 'The [[Moon]] orbits the [[Earth]] and [[Mars]].',
    expectedAnswers: ['Moon', 'Earth', 'Mars'],
  },
  {
    previousSource: 'The [[Moon]] orbits the [[Earth]] and [[Mars]].',
    nextSource: 'The [[Earth]] orbits the [[Sun]].',
    expectedAnswers: ['Earth', 'Sun'],
  },
])('replaces changed locations even when the blank count changes and an answer is reused: $nextSource', ({ previousSource, nextSource, expectedAnswers }) => {
  const created = deckReducer(state, { ...add, sourceText: previousSource })
  const started = deckReducer(created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const finished = created.flashcards.reduce((current, card, index) => deckReducer(current, {
    type: 'record-answer', sessionId: 'study', flashcardId: card.id, outcome: 'correct', now: 2000 + index * 1000,
  }), started)
  const edited = deckReducer(finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: nextSource, now: 5000 })
  expect(edited.flashcards).toMatchObject(expectedAnswers.map(answer => ({ answer, boxNumber: 1, nextReviewAtMs: 5000 })))
  expect(edited.flashcards.every(card => created.flashcards.every(previous => previous.id !== card.id))).toBe(true)
})
