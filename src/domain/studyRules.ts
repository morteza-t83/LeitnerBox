import type { Flashcard } from './Flashcard'
import type { StudySession } from './StudySession'
import type { StudyAnswer } from './StudyAnswer'
import { isDue } from './flashcardRules'

export type RegularOutcome = Exclude<StudyAnswer['outcome'], 'timeout'>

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

export function getCurrentCardId(session: StudySession) {
  return session.flashcardIds[getAnsweredCount(session)]
}

export function getStudyCounts(session: StudySession) {
  const recorded = session.answerHistory.slice(0, getAnsweredCount(session))
  const correct = recorded.filter(answer => answer.outcome === 'correct').length
  return { total: session.flashcardIds.length, correct, incorrect: recorded.length - correct }
}
