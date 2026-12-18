import { expect, test } from 'vitest'
import { deckReducer, initialState } from './deckReducer'

test('creates a deck with its supplied unique identity and trimmed name', () => {
  const state = deckReducer(initialState, { type: 'create', id: 'one', name: '  French  ' })
  expect(state.decks).toEqual([{ id: 'one', name: 'French' }])
})

test.each(['', '  ', 'French'])('rejects invalid create and rename names (%j)', name => {
  const state = { ...initialState, decks: [{ id: 'one', name: 'French' }, { id: 'two', name: 'German' }] }
  expect(() => deckReducer(state, { type: 'create', id: 'three', name })).toThrow()
  expect(() => deckReducer(state, { type: 'rename', id: 'two', name })).toThrow()
  expect(state.decks[1].name).toBe('German')
})

test('renames only the selected deck and allows its current name', () => {
  const state = { ...initialState, decks: [{ id: 'one', name: 'French' }, { id: 'two', name: 'German' }] }
  const renamed = deckReducer(state, { type: 'rename', id: 'two', name: 'Spanish' })
  expect(renamed.decks).toEqual([{ id: 'one', name: 'French' }, { id: 'two', name: 'Spanish' }])
  expect(deckReducer(renamed, { type: 'rename', id: 'two', name: 'Spanish' })).toEqual(renamed)
})

test.each(['', ' ', '.', '..', '\ud800'])('rejects deck identities that are unsafe in a URL (%j)', id => {
  expect(() => deckReducer(initialState, { type: 'create', id, name: 'French' })).toThrow()
})


test('rejects blank card text and duplicate identities', () => {
  const state = deckReducer(initialState, { type: 'create', id: 'one', name: 'French' })
  const add = { type: 'add-card' as const, id: 'card', deckId: 'one', question: 'Hello', answer: 'Bonjour', now: 1000 }
  expect(() => deckReducer(state, { ...add, question: '  ' })).toThrow()
  expect(() => deckReducer(state, { ...add, answer: '' })).toThrow()
  const created = deckReducer(state, add)
  expect(() => deckReducer(created, add)).toThrow()
  expect(() => deckReducer(created, { type: 'edit-card', id: 'card', question: '', answer: 'Bonjour' })).toThrow()
})
