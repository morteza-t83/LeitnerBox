import { expect, test } from 'vitest'
import { createStudyDeadlineTracker } from './studyDeadline'

test('returning to the current timed card uses its original deadline even after expiry', () => {
  const deadlineFor = createStudyDeadlineTracker()
  expect(deadlineFor('session', 'first', 1000)).toBe(16000)
  expect(deadlineFor('session', 'first', 8000)).toBe(16000)
  expect(deadlineFor('session', 'first', 20000)).toBe(16000)
})

test('a different card or session starts its own 15-second deadline', () => {
  const deadlineFor = createStudyDeadlineTracker()
  expect(deadlineFor('session', 'first', 1000)).toBe(16000)
  expect(deadlineFor('session', 'second', 2000)).toBe(17000)
  expect(deadlineFor('next-session', 'second', 3000)).toBe(18000)
})

test('a fresh page lifetime restarts the current card countdown', () => {
  const original = createStudyDeadlineTracker()
  expect(original('session', 'first', 1000)).toBe(16000)
  const reloaded = createStudyDeadlineTracker()
  expect(reloaded('session', 'first', 8000)).toBe(23000)
})
