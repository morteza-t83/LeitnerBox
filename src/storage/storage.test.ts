import { parseImport } from './importData'
import { serializeDecks } from './exportData'
import { expect, test, vi } from 'vitest'
import { getDeckCounts } from '../domain/flashcardRules'
import { getCurrentCardId, getStudyCounts } from '../domain/studyRules'
import { initialState } from '../state/deckReducer'
import { loadState, storageKey } from './storage'
import { commitChange, readCurrentState } from '../state/commitChange'

function memoryStorage() {
  let value: string | null = null
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => { value = next },
  }
}

test('test mode persists across reloads while preserving existing review times', () => {
  const storage = memoryStorage()
  const flashcards = [
    { id: 'one', deckId: 'deck', question: 'Q', answer: 'A', boxNumber: 1, nextReviewAtMs: 1000 },
    { id: 'two', deckId: 'deck', question: 'Q2', answer: 'A2', boxNumber: 5, nextReviewAtMs: 900000 },
  ]
  storage.setItem(storageKey, JSON.stringify({ decks: [{ id: 'deck', name: 'French' }], flashcards }))
  const original = loadState(storage).state
  expect(original.settings).toEqual({ testMode: false })

  const enabled = commitChange(storage, original, { type: 'set-test-mode', testMode: true })
  expect(loadState(storage)).toEqual({ state: enabled, error: null })
  expect(enabled.settings).toEqual({ testMode: true })
  expect(enabled.flashcards).toEqual(flashcards)

  const unavailable = { ...storage, setItem: () => { throw new Error('disk full') } }
  expect(() => commitChange(unavailable, enabled, { type: 'set-test-mode', testMode: false })).toThrow('Please try again')
  expect(loadState(storage).state).toEqual(enabled)

  const disabled = commitChange(storage, loadState(storage).state, { type: 'set-test-mode', testMode: false })
  expect(loadState(storage)).toEqual({ state: disabled, error: null })
  expect(disabled.settings).toEqual({ testMode: false })
  expect(disabled.flashcards).toEqual(flashcards)
})

test.each([null, {}, { testMode: 'true' }])('rejects invalid saved settings (%j)', settings => {
  const storage = memoryStorage()
  const saved = JSON.stringify({ ...initialState, settings })
  storage.setItem(storageKey, saved)
  expect(loadState(storage).state).toEqual(initialState)
  expect(loadState(storage).error).toBeTruthy()
  expect(storage.getItem()).toBe(saved)
})

test('empty storage opens the initial state without an error or writing data', () => {
  const storage = memoryStorage()
  expect(loadState(storage)).toEqual({ state: initialState, error: null })
  expect(storage.getItem()).toBeNull()
})

test('unavailable storage opens the initial state with error feedback', () => {
  const storage = {
    ...memoryStorage(),
    getItem: () => { throw new Error('Storage access denied') },
  }
  expect(loadState(storage)).toEqual({
    state: initialState,
    error: 'Saved data could not be loaded. You can start with an empty deck list.',
  })
})

test('creates and renames a deck that can be restored after reload', () => {
  const storage = memoryStorage()
  const created = commitChange(storage, initialState, { type: 'create', id: 'one', name: 'French' })
  expect(loadState(storage).state).toEqual(created)
  const renamed = commitChange(storage, created, { type: 'rename', id: 'one', name: 'Spanish' })
  expect(loadState(storage).state).toEqual({ ...initialState, decks: [{ id: 'one', name: 'Spanish' }] })
  expect(renamed.decks[0].name).toBe('Spanish')
})


test.each(['{broken', '{"decks":null}', '{"decks":[{"id":"one","name":" " }]}', '{"decks":[{"id":"one","name":"French"},{"id":"two","name":"French"}]}'])('recovers from invalid saved data without overwriting it', saved => {
  const storage = memoryStorage()
  storage.setItem(storageKey, saved)
  const loaded = loadState(storage)
  expect(loaded.state).toEqual(initialState)
  expect(loaded.error).toBeTruthy()
  expect(storage.getItem()).toBe(saved)
})

test.each(['{broken', '{"decks":null}'])('replaces invalid saved data only after a successful change (%s)', saved => {
  const storage = memoryStorage()
  storage.setItem(storageKey, saved)
  const loaded = loadState(storage)
  const create = { type: 'create', id: 'one', name: 'French' } as const
  const unavailable = { ...storage, setItem: () => { throw new Error('Quota exceeded') } }

  expect(loaded.error).toBeTruthy()
  expect(() => commitChange(unavailable, loaded.state, create)).toThrow('Please try again')
  expect(storage.getItem()).toBe(saved)
  expect(loaded.state).toEqual(initialState)

  const recovered = commitChange(storage, loaded.state, create)
  expect(loadState(storage)).toEqual({ state: recovered, error: null })
  expect(recovered.decks).toEqual([{ id: 'one', name: 'French' }])
})

test('a failed save leaves the previous deck name available when reloaded', () => {
  const storage = memoryStorage()
  const created = commitChange(storage, initialState, { type: 'create', id: 'one', name: 'French' })
  const unavailable = { ...storage, setItem: () => { throw new Error('disk full') } }
  expect(() => commitChange(unavailable, created, { type: 'rename', id: 'one', name: 'Spanish' })).toThrow('Please try again')
  expect(created.decks).toEqual([{ id: 'one', name: 'French' }])
  expect(loadState(storage).state.decks[0].name).toBe('French')

  const retried = commitChange(storage, created, { type: 'rename', id: 'one', name: 'Spanish' })
  expect(retried.decks).toEqual([{ id: 'one', name: 'Spanish' }])
  expect(loadState(storage)).toEqual({ state: retried, error: null })
})

test.each([
  { boxNumber: 6 },
  { nextReviewAtMs: 'tomorrow' },
  { deckId: 'missing' },
  { question: '' },
])('rejects invalid flashcard data (%j) without overwriting storage', invalid => {
  const storage = memoryStorage()
  const saved = JSON.stringify({
    decks: [{ id: 'one', name: 'French' }],
    flashcards: [{
      id: 'card', deckId: 'one', question: 'Hello', answer: 'Bonjour', boxNumber: 1, nextReviewAtMs: 1000,
      ...invalid,
    }],
  })
  storage.setItem(storageKey, saved)

  const loaded = loadState(storage)
  expect(loaded.state).toEqual(initialState)
  expect(loaded.error).toBeTruthy()
  expect(storage.getItem()).toBe(saved)
})

test.each(['.', '..', '\ud800'])('recovers from a saved deck with an unsafe URL identity (%j)', id => {
  const storage = memoryStorage()
  storage.setItem(storageKey, JSON.stringify({ decks: [{ id, name: 'French' }] }))
  expect(loadState(storage).state).toEqual(initialState)
  expect(loadState(storage).error).toBeTruthy()
})


test('card changes survive reload and preserve review state', () => {
  const storage = memoryStorage()
  let state = commitChange(storage, initialState, { type: 'create', id: 'one', name: 'French' })
  state = commitChange(storage, state, {
    type: 'add-card', id: 'card', deckId: 'one', question: ' Hello ', answer: ' Bonjour ', now: 1000,
  })
  expect(getDeckCounts(loadState(storage).state.flashcards, 'one', 1000)).toEqual({ total: 1, due: 1 })
  expect(loadState(storage).state.flashcards).toEqual([
    { id: 'card', deckId: 'one', question: 'Hello', answer: 'Bonjour', boxNumber: 1, nextReviewAtMs: 1000 },
  ])
  state = commitChange(storage, loadState(storage).state, {
    type: 'edit-card', id: 'card', question: 'Goodbye', answer: 'Au revoir',
  })
  expect(loadState(storage).state.flashcards[0]).toEqual({
    id: 'card', deckId: 'one', question: 'Goodbye', answer: 'Au revoir', boxNumber: 1, nextReviewAtMs: 1000,
  })
  expect(getDeckCounts(loadState(storage).state.flashcards, 'one', 1000)).toEqual({ total: 1, due: 1 })
  commitChange(storage, state, { type: 'remove-card', id: 'card' })
  expect(getDeckCounts(loadState(storage).state.flashcards, 'one', 1000)).toEqual({ total: 0, due: 0 })
  expect(loadState(storage).state.flashcards).toEqual([])
})

test('loads decks saved before flashcard management', () => {
  const storage = memoryStorage()
  storage.setItem(storageKey, '{"decks":[{"id":"one","name":"French"}]}')
  expect(loadState(storage)).toEqual({
    state: { ...initialState, decks: [{ id: 'one', name: 'French' }] }, error: null,
  })
})

test.each(['one', 'two'])('deleting deck %s saves the cascade and clears only its unfinished session', id => {
  const storage = memoryStorage()
  const state = {
    settings: { testMode: true },
    decks: [{ id: 'one', name: 'French' }, { id: 'two', name: 'German' }],
    flashcards: [
      { id: 'first', deckId: 'one', question: 'Hello', answer: 'Bonjour', boxNumber: 1 as const, nextReviewAtMs: 1000 },
      { id: 'second', deckId: 'two', question: 'Hello', answer: 'Hallo', boxNumber: 3 as const, nextReviewAtMs: 2000 },
    ],
    studySession: {
      id: 'session', deckId: 'one', mode: 'regular' as const, flashcardIds: ['first'],
      answerHistory: [], undoNumber: 0, elapsedMs: 0, lastStartedAtMs: 1000,
    },
  }
  storage.setItem(storageKey, JSON.stringify(state))
  expect(loadState(storage).state).toEqual(state)
  const write = vi.spyOn(storage, 'setItem')
  const loaded = loadState(storage).state
  const unavailable = { ...storage, setItem: () => { throw new Error('disk full') } }
  expect(() => commitChange(unavailable, loaded, { type: 'delete', id })).toThrow('Please try again')
  expect(loadState(storage).state).toEqual(state)

  const next = commitChange(storage, loaded, { type: 'delete', id })
  const remainingIndex = id === 'one' ? 1 : 0
  expect(next).toEqual({
    settings: state.settings,
    decks: [state.decks[remainingIndex]],
    flashcards: [state.flashcards[remainingIndex]],
    studySession: id === 'one' ? null : state.studySession,
  })
  expect(write).toHaveBeenCalledTimes(1)
  expect(loadState(storage).state).toEqual(next)
})

test.each([
  { mode: 'invalid' },
  { flashcardIds: ['first', 'first'] },
  { flashcardIds: ['second'] },
])('rejects invalid session data (%j) without overwriting storage', invalid => {
  const storage = memoryStorage()
  const saved = JSON.stringify({
    decks: [{ id: 'one', name: 'French' }, { id: 'two', name: 'German' }],
    flashcards: [
      { id: 'first', deckId: 'one', question: 'Hello', answer: 'Bonjour', boxNumber: 1, nextReviewAtMs: 1000 },
      { id: 'second', deckId: 'two', question: 'Hello', answer: 'Hallo', boxNumber: 3, nextReviewAtMs: 2000 },
    ],
    studySession: {
      id: 'session', deckId: 'one', mode: 'regular', flashcardIds: ['first'],
      answerHistory: [], undoNumber: 0, elapsedMs: 0, lastStartedAtMs: 1000,
      ...invalid,
    },
  })
  storage.setItem(storageKey, saved)
  expect(loadState(storage).state).toEqual(initialState)
  expect(loadState(storage).error).toBeTruthy()
  expect(storage.getItem()).toBe(saved)
})

test('reload restores the queue and recorded answer together, including running counts', () => {
  const storage = memoryStorage()
  let state = commitChange(storage, initialState, { type: 'create', id: 'deck', name: 'French' })
  for (const id of ['one', 'two', 'three']) {
    state = commitChange(storage, state, { type: 'add-card', id, deckId: 'deck', question: id, answer: 'A', now: 100 })
  }
  state = commitChange(storage, state, { type: 'start-study', id: 'session', deckId: 'deck', now: 100 })
  const grade = { type: 'record-answer', sessionId: 'session', flashcardId: 'one', outcome: 'correct', now: 200 } as const
  const unavailable = { ...storage, setItem: () => { throw new Error('disk full') } }
  expect(() => commitChange(unavailable, state, grade)).toThrow('Please try again')
  expect(loadState(storage).state).toEqual(state)
  const graded = commitChange(storage, state, grade)
  const reloaded = loadState(storage)
  expect(reloaded).toEqual({ state: { ...graded, undoFloor: 1 }, error: null })
  expect(reloaded.state.flashcards[0]).toMatchObject({ boxNumber: 2, nextReviewAtMs: 172800200 })
  const session = reloaded.state.studySession
  if (!session) throw new Error('Expected to resume the session')
  expect(getCurrentCardId(session)).toBe('two')
  expect(getStudyCounts(session)).toEqual({ total: 3, correct: 1, incorrect: 0 })
  expect(() => commitChange(storage, reloaded.state, { type: 'remove-card', id: 'two' })).toThrow()
  const next = commitChange(storage, reloaded.state, { ...grade, flashcardId: 'two', outcome: 'incorrect' })
  const nextSession = loadState(storage).state.studySession
  if (!nextSession) throw new Error('Expected to resume the session')
  expect(getCurrentCardId(nextSession)).toBe('three')
  expect(getStudyCounts(nextSession)).toEqual({ total: 3, correct: 1, incorrect: 1 })
  const ended = commitChange(storage, next, { type: 'end-study', sessionId: 'session', now: 2100 })
  expect(ended.studySession).toBeNull()
  expect(ended.studyResults).toEqual({ correct: 1, incorrect: 1, successPercentage: 50, durationMs: 2000, boxesChanged: 1 })
  expect(loadState(storage).state.studySession).toBeNull()
  expect(loadState(storage).state.studyResults).toBeUndefined()
  expect(ended.flashcards[2]).toEqual(state.flashcards[2])
})

test('rejects a saved correct answer with an impossible box transition', () => {
  const storage = memoryStorage()
  const saved = JSON.stringify({
    decks: [{ id: 'deck', name: 'Science' }], settings: { testMode: true },
    flashcards: [
      { id: 'first', deckId: 'deck', question: 'Q', answer: 'A', boxNumber: 5, nextReviewAtMs: 120200 },
      { id: 'second', deckId: 'deck', question: 'Q2', answer: 'A2', boxNumber: 1, nextReviewAtMs: 100 },
    ],
    studySession: { id: 'session', deckId: 'deck', mode: 'regular', flashcardIds: ['first', 'second'],
      answerHistory: [{ flashcardId: 'first', outcome: 'correct', previousBox: 1, nextBox: 5,
        previousNextReviewAtMs: 100, nextReviewAtMs: 120200 }], undoNumber: 0, elapsedMs: 0, lastStartedAtMs: 100 },
  })
  storage.setItem(storageKey, saved)

  expect(loadState(storage).state).toEqual(initialState)
  expect(loadState(storage).error).toBeTruthy()
  expect(storage.getItem()).toBe(saved)
})

test.each([
  { description: 'regular session timeout', answer: { outcome: 'timeout', nextBox: 1 }, card: { boxNumber: 1 } },
  { description: 'saved box mismatch', answer: {}, card: { boxNumber: 3 } },
  { description: 'saved review time mismatch', answer: {}, card: { nextReviewAtMs: 120201 } },
  { description: 'invalid previous review date', answer: { previousNextReviewAtMs: 1e20 }, card: {} },
  { description: 'invalid next review date', answer: { nextReviewAtMs: 1e20 }, card: {} },
])('rejects inconsistent saved history: $description', ({ answer, card }) => {
  const storage = memoryStorage()
  const saved = JSON.stringify({
    decks: [{ id: 'deck', name: 'Science' }], settings: { testMode: true },
    flashcards: [
      { id: 'first', deckId: 'deck', question: 'Q', answer: 'A', boxNumber: 2, nextReviewAtMs: 120200, ...card },
      { id: 'second', deckId: 'deck', question: 'Q2', answer: 'A2', boxNumber: 1, nextReviewAtMs: 100 },
    ],
    studySession: { id: 'session', deckId: 'deck', mode: 'regular', flashcardIds: ['first', 'second'],
      answerHistory: [{ flashcardId: 'first', outcome: 'correct', previousBox: 1, nextBox: 2,
        previousNextReviewAtMs: 100, nextReviewAtMs: 120200, ...answer }], undoNumber: 0, elapsedMs: 0, lastStartedAtMs: 100 },
  })
  storage.setItem(storageKey, saved)

  expect(loadState(storage).state).toEqual(initialState)
  expect(loadState(storage).error).toBeTruthy()
  expect(storage.getItem()).toBe(saved)
})

test('rejects a timed session with an undone answer', () => {
  const storage = memoryStorage()
  storage.setItem(storageKey, JSON.stringify({
    decks: [{ id: 'deck', name: 'Science' }], settings: { testMode: true },
    flashcards: [{ id: 'first', deckId: 'deck', question: 'Q', answer: 'A', boxNumber: 1, nextReviewAtMs: 100 }],
    studySession: { id: 'session', deckId: 'deck', mode: 'timed', flashcardIds: ['first'],
      answerHistory: [{ flashcardId: 'first', outcome: 'correct', previousBox: 1, nextBox: 2,
        previousNextReviewAtMs: 100, nextReviewAtMs: 120200 }], undoNumber: 1, elapsedMs: 0, lastStartedAtMs: 100 },
  }))
  expect(loadState(storage).state).toEqual(initialState)
  expect(loadState(storage).error).toBeTruthy()
})

test('restores a genuine timed timeout even after changing test mode', () => {
  const storage = memoryStorage()
  let state = commitChange(storage, initialState, { type: 'create', id: 'deck', name: 'Science' })
  for (const id of ['one', 'two']) {
    state = commitChange(storage, state, { type: 'add-card', id, deckId: 'deck', question: id, answer: 'A', now: 100 })
  }
  state = commitChange(storage, state, { type: 'start-study', id: 'session', deckId: 'deck', now: 100, mode: 'timed' })
  state = commitChange(storage, state, { type: 'record-answer', sessionId: 'session', flashcardId: 'one', outcome: 'incorrect', now: 15100, deadline: 15100 })
  state = commitChange(storage, state, { type: 'set-test-mode', testMode: true })
  expect(loadState(storage)).toEqual({ state, error: null })
  expect(state.studySession?.answerHistory[0].outcome).toBe('timeout')
})

test('edited cloze source and independent review schedules survive reload and export/import', () => {
  const storage = memoryStorage()
  const deck = commitChange(storage, initialState, { type: 'create', id: 'deck', name: 'Science' })
  const created = commitChange(storage, deck, { type: 'add-cloze', id: 'cloze', deckId: 'deck', sourceText: '[[Earth]] orbits [[Sun]].', now: 1000 })
  const started = commitChange(storage, created, { type: 'start-study', id: 'study', deckId: 'deck', now: 1000 })
  const graded = commitChange(storage, started, { type: 'record-answer', sessionId: 'study', flashcardId: created.flashcards[0].id, outcome: 'correct', now: 2000 })
  const finished = commitChange(storage, graded, { type: 'end-study', sessionId: 'study', now: 3000 })
  const sourceText = '[[Earth]] circles [[Moon]].'
  const edited = commitChange(storage, finished, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText, now: 4000 })
  const reloaded = loadState(storage)
  expect(reloaded.error).toBeNull()
  expect(reloaded.state.flashcards).toEqual(edited.flashcards)
  const imported = parseImport(serializeDecks(reloaded.state.decks, reloaded.state.flashcards))
  expect(imported.flashcards).toMatchObject([
    { id: created.flashcards[0].id, answer: 'Earth', boxNumber: 2, nextReviewAtMs: 172802000, cloze: { sourceText } },
    { answer: 'Moon', boxNumber: 1, nextReviewAtMs: 4000, cloze: { sourceText } },
  ])
  const restored = commitChange(storage, initialState, { type: 'import', data: imported, confirmedReplacements: [] })
  const editedAgain = commitChange(storage, restored, { type: 'edit-cloze', id: 'cloze', deckId: 'deck', sourceText: 'Our [[Earth]].', now: 5000 })
  expect(editedAgain.flashcards).toMatchObject([{ id: created.flashcards[0].id, boxNumber: 2, nextReviewAtMs: 172802000, question: 'Our ____.' }])
})

test('import rejects multiple generated cards claiming the same blank', () => {
  const card = { id: 'cloze:0', deckId: 'deck', question: '____.', answer: 'Earth', boxNumber: 1, nextReviewAtMs: 1000,
    cloze: { id: 'cloze', sourceText: '[[Earth]].' }, clozeSource: { id: 'cloze:0', clozeId: 'cloze', flashcardId: 'cloze:0', clozeBlank: 'Earth' } }
  const duplicate = { ...card, id: 'cloze:1', clozeSource: { ...card.clozeSource, id: 'cloze:1', flashcardId: 'cloze:1' } }
  expect(() => parseImport(JSON.stringify({ decks: [{ id: 'deck', name: 'Science' }], flashcards: [card, duplicate] }))).toThrow('Invalid cloze card group')
})

test('reload preserves applied grades but clears undo and redo availability', () => {
  const storage = memoryStorage()
  let state = commitChange(storage, initialState, { type: 'create', id: 'deck', name: 'French' })
  for (const id of ['one', 'two', 'three']) {
    state = commitChange(storage, state, { type: 'add-card', id, deckId: 'deck', question: id, answer: 'A', now: 100 })
  }
  state = commitChange(storage, state, { type: 'start-study', id: 'session', deckId: 'deck', now: 100 })
  const grade = { type: 'record-answer', sessionId: 'session', flashcardId: 'one', outcome: 'correct', now: 200 } as const
  const undo = { type: 'undo-answer', sessionId: 'session', flashcardId: 'two' } as const
  const graded = commitChange(storage, state, grade)
  expect(() => commitChange(storage, loadState(storage).state, undo)).toThrow()
  const second = commitChange(storage, graded, { ...grade, flashcardId: 'two' })
  const undone = commitChange(storage, second, { ...undo, flashcardId: 'three' })
  commitChange(storage, loadState(storage).state, { type: 'set-test-mode', testMode: true })
  const synchronized = readCurrentState(storage, undone).state
  expect(synchronized.settings.testMode).toBe(true)
  expect(synchronized.studySession?.undoNumber).toBe(1)
  const reapplied = commitChange(storage, synchronized, { ...undo, type: 'redo-answer' })
  expect(reapplied.flashcards).toEqual(second.flashcards)
  commitChange(storage, reapplied, { ...undo, flashcardId: 'three' })
  const reloaded = loadState(storage).state
  expect(reloaded.flashcards).toEqual(graded.flashcards)
  expect(reloaded.studySession?.answerHistory).toHaveLength(1)
  expect(reloaded.studySession?.undoNumber).toBe(0)
  expect(() => commitChange(storage, reloaded, undo)).toThrow()
  expect(() => commitChange(storage, reloaded, { ...undo, type: 'redo-answer' })).toThrow()
  const newGrade = commitChange(storage, reloaded, { ...grade, flashcardId: 'two' })
  expect(commitChange(storage, newGrade, { ...undo, flashcardId: 'three' }).flashcards).toEqual(undone.flashcards)
})
