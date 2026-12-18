import { expect, test } from 'vitest'
import { scheduleReview } from './leitnerRules'
import type { BoxNumber } from './BoxNumber'

const now = 1_000_000

const cases: [BoxNumber, BoxNumber, number, number][] = [
  [1, 2, 173_800_000, 1_120_000],
  [2, 3, 346_600_000, 1_240_000],
  [3, 4, 692_200_000, 1_480_000],
  [4, 5, 1_383_400_000, 1_960_000],
  [5, 5, 1_383_400_000, 1_960_000],
]

test.each(cases)('correct from Box %i moves to Box %i in both modes', (box, destination, regularAt, testAt) => {
  expect(scheduleReview(box, 'correct', now, { testMode: false })).toEqual({
    boxNumber: destination, nextReviewAtMs: regularAt,
  })
  expect(scheduleReview(box, 'correct', now, { testMode: true })).toEqual({
    boxNumber: destination, nextReviewAtMs: testAt,
  })
})

test.each(cases.map(([box]) => box))('incorrect or timed-out from Box %i returns to Box 1', box => {
  for (const outcome of ['incorrect', 'timeout'] as const) {
    expect(scheduleReview(box, outcome, now, { testMode: false })).toEqual({
      boxNumber: 1, nextReviewAtMs: 87_400_000,
    })
    expect(scheduleReview(box, outcome, now, { testMode: true })).toEqual({
      boxNumber: 1, nextReviewAtMs: 1_060_000,
    })
  }
})
