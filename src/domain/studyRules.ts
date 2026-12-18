import type { Flashcard } from './Flashcard'
import type { StudySession } from './StudySession'
import type { StudyAnswer } from './StudyAnswer'
import { isDue } from './flashcardRules'

export type RegularOutcome = Exclude<StudyAnswer['outcome'], 'timeout'>
export const timedCardSeconds = 15
export const timedWarningSeconds = 5

export function getCardDeadline(now: number) {
  return now + timedCardSeconds * 1000
}

export function hasExpired(deadline: number, now: number) {
  return now >= deadline
}

export function getSecondsRemaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}

export function getDueCards(cards: Flashcard[], deckId: string, now: number) {
  return cards.filter(card => card.deckId === deckId && isDue(card, now))
    .sort((first, second) => first.nextReviewAtMs - second.nextReviewAtMs)
}

export function getEarliestReview(cards: Flashcard[], deckId: string) {
  const deckCards = cards.filter(card => card.deckId === deckId)
  return deckCards.length ? deckCards.reduce((earliest, card) => Math.min(earliest, card.nextReviewAtMs), Infinity) : null
}

export function getAnsweredCount(session: StudySession) {
  return session.answerHistory.length - session.undoNumber
}

export function canUndoAnswer(session: StudySession, undoFloor = 0) {
  return session.mode === 'regular' && getAnsweredCount(session) > undoFloor
}

export function canRedoAnswer(session: StudySession) {
  return session.mode === 'regular' && session.undoNumber > 0
}

export function getCurrentCardId(session: StudySession) {
  return session.flashcardIds[getAnsweredCount(session)]
}

export function getStudyCounts(session: StudySession) {
  const recorded = session.answerHistory.slice(0, getAnsweredCount(session))
  const correct = recorded.filter(answer => answer.outcome === 'correct').length
  return { total: session.flashcardIds.length, correct, incorrect: recorded.length - correct }
}

export function getStudyResults(session: StudySession, now: number) {
  const { correct, incorrect } = getStudyCounts(session)
  const answered = getAnsweredCount(session)
  const recorded = session.answerHistory.slice(0, answered)
  return {
    correct,
    incorrect,
    successPercentage: answered === 0 ? 0 : correct / answered * 100,
    durationMs: session.elapsedMs + Math.max(0, now - session.lastStartedAtMs),
    boxesChanged: recorded.filter(answer => answer.previousBox !== answer.nextBox).length,
    ...(session.mode === 'timed' ? {
      timeouts: recorded.filter(answer => answer.outcome === 'timeout').length,
    } : {}),
  }
}
