import type { Flashcard } from './Flashcard'
import type { StudySession } from './StudySession'

export function getDueCards(cards: Flashcard[], deckId: string, now: number) {
  return cards.filter(card => card.deckId === deckId && card.nextReviewAtMs <= now)
    .sort((first, second) => first.nextReviewAtMs - second.nextReviewAtMs)
}

export function getCurrentCardId(session: StudySession) {
  return session.flashcardIds[session.answerHistory.length - session.undoNumber]
}

export function getStudyCounts(session: StudySession) {
  const recorded = session.answerHistory.slice(0, session.answerHistory.length - session.undoNumber)
  const correct = recorded.filter(answer => answer.outcome === 'correct').length
  return { total: session.flashcardIds.length, correct, incorrect: recorded.length - correct }
}
