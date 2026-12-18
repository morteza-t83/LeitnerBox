import { getDeckDataError, isDeck, isFlashcard, isFiniteNumber, isReviewTime } from '../domain/dataValidation'
import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import type { StudySession } from '../domain/StudySession'
import type { StudyAnswer } from '../domain/StudyAnswer'
import type { Settings } from '../domain/Settings'
import { isBoxNumber, isValidFlashcardId } from '../domain/flashcardRules'
import { isValidDeckId } from '../domain/deckRules'
import { getAnsweredCount } from '../domain/studyRules'
import { getNextBox } from '../domain/leitnerRules'
import type { AppState } from '../state/deckReducer'
import { initialState } from '../state/deckReducer'

export const storageKey = 'leitner-box'
export type StateStorage = Pick<Storage, 'getItem' | 'setItem'>

export function getRecordedSession(session: AppState['studySession']) {
  return session && { ...session, answerHistory: session.answerHistory.slice(0, getAnsweredCount(session)), undoNumber: 0 }
}

function isSettings(value: unknown): value is Settings {
  return typeof value === 'object' && value !== null
    && 'testMode' in value && typeof value.testMode === 'boolean'
}

function isStudyAnswer(value: unknown): value is StudyAnswer {
  return typeof value === 'object' && value !== null
    && 'flashcardId' in value && isValidFlashcardId(value.flashcardId)
    && 'outcome' in value && (value.outcome === 'correct' || value.outcome === 'incorrect' || value.outcome === 'timeout')
    && 'nextBox' in value && isBoxNumber(value.nextBox)
    && 'previousBox' in value && isBoxNumber(value.previousBox)
    && value.nextBox === getNextBox(value.previousBox, value.outcome)
    && 'previousNextReviewAtMs' in value && isReviewTime(value.previousNextReviewAtMs)
    && 'nextReviewAtMs' in value && isReviewTime(value.nextReviewAtMs)
}

function isStudySession(value: unknown): value is StudySession {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'string' && value.id.trim().length > 0
    && 'deckId' in value && isValidDeckId(value.deckId)
    && 'mode' in value && (value.mode === 'regular' || value.mode === 'timed')
    && 'flashcardIds' in value && Array.isArray(value.flashcardIds) && value.flashcardIds.every(isValidFlashcardId)
    && 'answerHistory' in value && Array.isArray(value.answerHistory) && value.answerHistory.every(isStudyAnswer)
    && 'undoNumber' in value && isFiniteNumber(value.undoNumber)
    && Number.isInteger(value.undoNumber) && value.undoNumber >= 0
    && 'elapsedMs' in value && isFiniteNumber(value.elapsedMs) && value.elapsedMs >= 0
    && 'lastStartedAtMs' in value && isFiniteNumber(value.lastStartedAtMs)
}

function hasConsistentHistory(session: StudySession, flashcards: Flashcard[]): boolean {
  const answered = getAnsweredCount(session)
  return session.answerHistory.every((answer, index) => {
    if (answer.flashcardId !== session.flashcardIds[index]
        || (session.mode === 'regular' && answer.outcome === 'timeout')) return false
    const card = flashcards.find(card => card.id === answer.flashcardId)
    const applied = index < answered
    return card?.boxNumber === (applied ? answer.nextBox : answer.previousBox)
      && card.nextReviewAtMs === (applied ? answer.nextReviewAtMs : answer.previousNextReviewAtMs)
  })
}

function parseAppState(value: unknown): AppState | null {
  if (typeof value !== 'object' || value === null || !('decks' in value)
      || !Array.isArray(value.decks) || !value.decks.every(isDeck)) return null
  const decks: Deck[] = value.decks
  const deckIds = new Set(decks.map(deck => deck.id))
  if (deckIds.size !== decks.length || new Set(decks.map(deck => deck.name)).size !== decks.length) return null
  const savedCards = 'flashcards' in value ? value.flashcards : []
  if (!Array.isArray(savedCards) || !savedCards.every(isFlashcard)) return null
  const flashcards: Flashcard[] = savedCards
  if (getDeckDataError({ decks, flashcards })) return null
  const settings = 'settings' in value ? value.settings : initialState.settings
  if (!isSettings(settings)) return null
  if (!('studySession' in value)) return { decks, flashcards, settings }
  const studySession = value.studySession
  if (studySession !== null && (!isStudySession(studySession) || !deckIds.has(studySession.deckId))) return null
  if (studySession) {
    const sessionCardIds = new Set(studySession.flashcardIds)
    if (sessionCardIds.size !== studySession.flashcardIds.length
        || studySession.flashcardIds.some(id => !flashcards.some(card => card.id === id && card.deckId === studySession.deckId))
        || studySession.undoNumber > studySession.answerHistory.length
        || (studySession.mode === 'timed' && studySession.undoNumber !== 0)
        || getAnsweredCount(studySession) >= studySession.flashcardIds.length
        || !hasConsistentHistory(studySession, flashcards)) return null
  }
  const recorded = getRecordedSession(studySession)
  const answered = recorded?.answerHistory.length ?? 0
  return { decks, flashcards, settings, studySession: recorded,
    ...(recorded?.mode === 'regular' && answered > 0 ? { undoFloor: answered } : {}) }
}

export function loadState(storage: StateStorage): { state: AppState; error: string | null } {
  try {
    const saved = storage.getItem(storageKey)
    if (saved === null) return { state: initialState, error: null }
    const value: unknown = JSON.parse(saved)
    const state = parseAppState(value)
    if (state) return { state, error: null }
  } catch {
    // Invalid JSON and an unavailable storage area both use the same recovery path.
  }

  return { state: initialState, error: 'Saved data could not be loaded. You can start with an empty deck list.' }
}

export function saveState(storage: StateStorage, state: AppState): void {
  try {
    const { decks, flashcards, settings, studySession } = state
    storage.setItem(storageKey, JSON.stringify({ decks, flashcards, settings, studySession: getRecordedSession(studySession) }))
  } catch {
    throw new Error('Could not save your changes. Please try again.')
  }
}
