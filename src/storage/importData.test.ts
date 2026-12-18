import { expect, test } from 'vitest'
import { serializeDecks } from './exportData'
import { parseImport } from './importData'
import { commitChange } from '../state/commitChange'
import { initialState } from '../state/deckReducer'
import { loadState, storageKey } from './storage'

const fixture = '{"decks":[{"id":"french","name":"French"}],"flashcards":[{"id":"bonjour","deckId":"french","question":"Hello","answer":"Bonjour","boxNumber":3,"nextReviewAtMs":12345}]}'

test('imports an independent fixture additively and restores review progress on reload', () => {
  let saved = JSON.stringify({ ...initialState, decks: [{ id: 'existing', name: 'German' }] })
  const storage = {
    getItem: () => saved,
    setItem: (key: string, value: string) => {
      expect(key).toBe(storageKey)
      saved = value
    },
  }
  const next = commitChange(storage, loadState(storage).state, {
    type: 'import', data: parseImport(fixture), confirmedReplacements: [],
  })
  expect(next.decks.map(deck => deck.name)).toEqual(['German', 'French'])
  expect(next.flashcards).toEqual([{
    id: 'bonjour', deckId: 'french', question: 'Hello', answer: 'Bonjour', boxNumber: 3, nextReviewAtMs: 12345,
  }])
  expect(loadState(storage)).toEqual({ state: next, error: null })
})

test('replacement requires confirmation and removes old cards while retaining unrelated data', () => {
  const original = {
    ...initialState,
    decks: [{ id: 'old', name: 'French' }, { id: 'german', name: 'German' }],
    flashcards: [{ id: 'bonjour', deckId: 'old', question: 'Old', answer: 'Old', boxNumber: 1 as const, nextReviewAtMs: 0 }],
  }
  let saved = JSON.stringify(original)
  const storage = {
    getItem: () => saved,
    setItem: (_key: string, value: string) => { saved = value },
  }
  const action = { type: 'import' as const, data: parseImport(fixture), confirmedReplacements: [] }
  expect(() => commitChange(storage, original, action)).toThrow('confirm')
  expect(loadState(storage).state).toEqual(original)
  const next = commitChange(storage, original, { ...action, confirmedReplacements: [{ id: 'old', name: 'French' }] })
  expect(next.decks).toEqual([{ id: 'german', name: 'German' }, { id: 'french', name: 'French' }])
  expect(next.flashcards).toEqual(action.data.flashcards)
  expect(loadState(storage).state).toEqual(next)
})

test.each([
  '{broken',
  '{"decks":[]}',
  '{"decks":[],"flashcards":[{"id":"orphan","deckId":"missing","question":"Q","answer":"A","boxNumber":1,"nextReviewAtMs":0}]}',
  fixture.replace('"boxNumber":3', '"boxNumber":9'),
  fixture.replace('12345', '1e100'),
  fixture.replace('"name":"French"', '"name":""'),
])('rejects invalid import %s', json => {
  expect(() => parseImport(json)).toThrow()
})

test.each([
  { decks: [{ id: 'french', name: 'German' }], flashcards: [], error: 'deck ID' },
  {
    decks: [{ id: 'german', name: 'German' }],
    flashcards: [{ id: 'bonjour', deckId: 'german', question: 'Q', answer: 'A', boxNumber: 1 as const, nextReviewAtMs: 0 }],
    error: 'flashcard ID',
  },
])('rejects a remaining $error conflict without writing', ({ decks, flashcards, error }) => {
  const original = { ...initialState, decks, flashcards }
  const saved = JSON.stringify(original)
  const storage = {
    getItem: () => saved,
    setItem: () => { throw new Error('Unexpected write') },
  }
  expect(() => commitChange(storage, original, {
    type: 'import', data: parseImport(fixture), confirmedReplacements: [],
  })).toThrow(error)
  expect(loadState(storage).state).toEqual(original)
})

test('exported data can be imported with all review progress intact', () => {
  const data = parseImport(fixture)
  expect(parseImport(serializeDecks(data.decks, data.flashcards))).toEqual(data)
})

test('rejects a stale confirmation when a deck has been renamed', () => {
  const data = parseImport(fixture)
  data.decks.push({ id: 'spanish', name: 'Spanish' })
  const state = { ...initialState, decks: [{ id: 'old', name: 'Spanish' }] }
  const storage = {
    getItem: () => JSON.stringify(state),
    setItem: () => { throw new Error('Unexpected write') },
  }
  expect(() => commitChange(storage, state, {
    type: 'import', data, confirmedReplacements: [{ id: 'old', name: 'French' }],
  })).toThrow('confirm')
  expect(loadState(storage).state).toEqual(state)
})
