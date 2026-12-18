import { expect, test, vi } from 'vitest'
import { getDeckCounts } from '../domain/flashcardRules'
import { initialState } from '../state/deckReducer'
import { loadState, storageKey } from './storage'
import { commitChange } from '../state/commitChange'

function memoryStorage() {
  let value: string | null = null
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => { value = next },
  }
}

test('creates and renames a deck that can be restored after reload', () => {
  const storage = memoryStorage()
  const created = commitChange(storage, initialState, { type: 'create', id: 'one', name: 'French' })
  expect(loadState(storage).state).toEqual(created)
  const renamed = commitChange(storage, created, { type: 'rename', id: 'one', name: 'Spanish' })
  expect(loadState(storage).state).toEqual({ decks: [{ id: 'one', name: 'Spanish' }], flashcards: [] })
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

test('a failed save leaves the previous deck name available when reloaded', () => {
  const storage = memoryStorage()
  const created = commitChange(storage, initialState, { type: 'create', id: 'one', name: 'French' })
  const unavailable = { ...storage, setItem: () => { throw new Error('disk full') } }
  expect(() => commitChange(unavailable, created, { type: 'rename', id: 'one', name: 'Spanish' })).toThrow('Please try again')
  expect(loadState(storage).state.decks[0].name).toBe('French')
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
    state: { decks: [{ id: 'one', name: 'French' }], flashcards: [] }, error: null,
  })
})

test.each(['one', 'two'])('deleting deck %s saves the cascade and clears only its unfinished session', id => {
  const storage = memoryStorage()
  const state = {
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
