import { getCardDeadline } from '../domain/studyRules'

export function createStudyDeadlineTracker() {
  let current: { sessionId: string; cardId: string; deadline: number } | undefined
  return (sessionId: string, cardId: string, now: number) => {
    if (current?.sessionId !== sessionId || current.cardId !== cardId) {
      current = { sessionId, cardId, deadline: getCardDeadline(now) }
    }
    return current.deadline
  }
}
