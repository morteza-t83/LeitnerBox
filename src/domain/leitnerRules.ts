import type { BoxNumber } from './BoxNumber'
import type { Flashcard } from './Flashcard'
import type { Settings } from './Settings'
import type { StudyAnswer } from './StudyAnswer'

const nextBox: Record<BoxNumber, BoxNumber> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 }
const interval: Record<BoxNumber, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 }

export function getNextBox(currentBox: BoxNumber, outcome: StudyAnswer['outcome']): BoxNumber {
  return outcome === 'correct' ? nextBox[currentBox] : 1
}

export function scheduleReview(
  currentBox: BoxNumber,
  outcome: StudyAnswer['outcome'],
  now: number,
  settings: Settings,
): Pick<Flashcard, 'boxNumber' | 'nextReviewAtMs'> {
  const boxNumber = getNextBox(currentBox, outcome)
  const unitMs = settings.testMode ? 60_000 : 86_400_000
  return { boxNumber, nextReviewAtMs: now + interval[boxNumber] * unitMs }
}
