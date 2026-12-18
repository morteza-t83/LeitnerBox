import { expect, test } from 'vitest'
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
  expect(loadState(storage).state).toEqual({ decks: [{ id: 'one', name: 'Spanish' }] })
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
