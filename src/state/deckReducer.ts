import type { DeckData } from '../domain/dataValidation'
import { removeDecks } from './removeDecks'
import { importDecks } from './importDecks'
import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import type { StudySession } from '../domain/StudySession'
import type { StudyAnswer } from '../domain/StudyAnswer'
import type { Settings } from '../domain/Settings'
import { isCardText, isValidFlashcardId } from '../domain/flashcardRules'
import { isValidDeckId, isValidDeckName } from '../domain/deckRules'
import { canRedoAnswer, canUndoAnswer, getAnsweredCount, getCurrentCardId, getDueCards, getStudyResults, hasExpired } from '../domain/studyRules'
import type { RegularOutcome } from '../domain/studyRules'
import { scheduleReview } from '../domain/leitnerRules'
import { createClozeCards, editClozeCards, getCloze } from '../domain/clozeRules'

export interface AppState {
  decks: Deck[]
  flashcards: Flashcard[]
  settings: Settings
  studySession?: StudySession | null
  studyResults?: ReturnType<typeof getStudyResults>
  undoFloor?: number
}

export const initialState: AppState = { decks: [], flashcards: [], settings: { testMode: false } }

export type DeckAction =
  | { type: 'import'; data: DeckData; confirmedReplacements: Deck[] }
  | { type: 'create'; id: string; name: string }
  | { type: 'rename'; id: string; name: string }
  | { type: 'delete'; id: string }
  | { type: 'add-card'; id: string; deckId: string; question: string; answer: string; now: number }
  | { type: 'add-cloze'; id: string; deckId: string; sourceText: string; now: number }
  | { type: 'edit-cloze'; id: string; deckId: string; sourceText: string; now: number }
  | { type: 'edit-card'; id: string; question: string; answer: string }
  | { type: 'remove-card'; id: string }
  | { type: 'set-test-mode'; testMode: boolean }
  | { type: 'start-study'; id: string; deckId: string; now: number; mode?: StudySession['mode'] }
  | { type: 'record-answer'; sessionId: string; flashcardId: string; outcome: RegularOutcome; now: number; deadline?: number }
  | { type: 'undo-answer'; sessionId: string; flashcardId: string }
  | { type: 'redo-answer'; sessionId: string; flashcardId: string }
  | { type: 'end-study'; sessionId: string; now: number; flashcardId?: string; deadline?: number }

export function deckReducer(state: AppState, action: DeckAction): AppState {
  if (action.type === 'import') return importDecks(state, action.data, action.confirmedReplacements)
  if (action.type === 'record-answer') return recordAnswer(state, action)
  if (action.type === 'undo-answer' || action.type === 'redo-answer') return changeAnswer(state, action)
  if (action.type === 'end-study') {
    if (state.studySession?.id !== action.sessionId) throw new Error('Study session not found.')
    if (!Number.isFinite(action.now)) throw new Error('Invalid study end time.')
    if (state.studySession.mode === 'timed' && action.deadline !== undefined
        && action.flashcardId === getCurrentCardId(state.studySession) && hasExpired(action.deadline, action.now)) {
      const updated = recordAnswer(state, {
        ...action, type: 'record-answer', flashcardId: action.flashcardId, outcome: 'incorrect',
      })
      if (!updated.studySession) return updated
      return { ...updated, studySession: null, studyResults: getStudyResults(updated.studySession, action.now) }
    }
    return { ...state, studySession: null, undoFloor: undefined, studyResults: getStudyResults(state.studySession, action.now) }
  }
  if (action.type === 'start-study') {
    if (state.studySession) throw new Error('Resume your unfinished study session first.')
    if (!state.decks.some(deck => deck.id === action.deckId)) throw new Error('Deck not found.')
    if (!action.id.trim() || !Number.isFinite(action.now)) throw new Error('Invalid study session.')
    const cards = getDueCards(state.flashcards, action.deckId, action.now)
    if (!cards.length) throw new Error('No flashcards are due for review.')
    return { ...state, studyResults: undefined, undoFloor: undefined, studySession: {
      id: action.id, deckId: action.deckId, mode: action.mode ?? 'regular', flashcardIds: cards.map(card => card.id),
      answerHistory: [], undoNumber: 0, elapsedMs: 0, lastStartedAtMs: action.now,
    } }
  }
  if (action.type === 'set-test-mode') {
    return { ...state, settings: { ...state.settings, testMode: action.testMode } }
  }
  if (action.type === 'delete') {
    if (!state.decks.some(deck => deck.id === action.id)) throw new Error('Deck not found.')
    return removeDecks(state, new Set([action.id]))
  }
  if (action.type === 'add-cloze') {
    if (!state.decks.some(deck => deck.id === action.deckId)) throw new Error('Deck not found.')
    if (!isValidFlashcardId(action.id)) throw new Error('Invalid cloze ID.')
    if (!Number.isFinite(action.now)) throw new Error('Invalid review time.')
    const cards = createClozeCards({ id: action.id, sourceText: action.sourceText }, action.deckId, action.now)
    const existingIds = new Set(state.flashcards.map(card => card.id))
    if (cards.some(card => existingIds.has(card.id))) throw new Error('Duplicate flashcard ID.')
    return { ...state, flashcards: [...state.flashcards, ...cards] }
  }
  if (action.type === 'edit-cloze') {
    if (!Number.isFinite(action.now)) throw new Error('Invalid review time.')
    const group = state.flashcards.filter(card => card.deckId === action.deckId && getCloze(card)?.id === action.id)
    if (!group.length) throw new Error('Cloze sentence not found.')
    const existingIds = new Set(state.flashcards.map(card => card.id))
    const updated = editClozeCards({ id: action.id, sourceText: action.sourceText }, action.deckId, action.now, group, existingIds)
    const updatedIds = new Set(updated.map(card => card.id))
    if (group.some(card => !updatedIds.has(card.id) && state.studySession?.flashcardIds.includes(card.id))) {
      throw new Error('Finish your study session before removing or replacing its flashcards.')
    }
    const groupIds = new Set(group.map(card => card.id))
    return { ...state, flashcards: [...state.flashcards.filter(card => !groupIds.has(card.id)), ...updated] }
  }
  if (action.type === 'add-card' || action.type === 'edit-card' || action.type === 'remove-card') {
    return { ...state, flashcards: updateFlashcards(state, action) }
  }
  const name = action.name.trim()
  const existing = state.decks.find(deck => deck.id === action.id)
  if (action.type === 'create' && existing) throw new Error('Deck ID already exists.')
  if (action.type === 'rename' && !existing) throw new Error('Deck not found.')
  if (!isValidDeckId(action.id)) throw new Error('Invalid deck ID.')
  if (!isValidDeckName(name)) throw new Error('Enter a deck name.')
  if (state.decks.some(deck => deck.id !== action.id && deck.name === name)) {
    throw new Error('A deck with that name already exists.')
  }

  return {
    ...state,
    decks: action.type === 'create'
      ? [...state.decks, { id: action.id, name }]
      : state.decks.map(deck => deck.id === action.id ? { ...deck, name } : deck),
  }
}

function updateFlashcards(
  state: AppState,
  action: Extract<DeckAction, { type: 'add-card' | 'edit-card' | 'remove-card' }>,
): Flashcard[] {
  const existing = state.flashcards.find(card => card.id === action.id)
  if (action.type === 'remove-card') {
    if (!existing) throw new Error('Flashcard not found.')
    if (state.studySession?.flashcardIds.includes(action.id)) {
      throw new Error('Finish your study session before removing this flashcard.')
    }
    return state.flashcards.filter(card => card.id !== action.id)
  }

  const question = action.question.trim()
  const answer = action.answer.trim()
  if (!isCardText(question) || !isCardText(answer)) {
    throw new Error('Enter both a question and an answer.')
  }
  if (action.type === 'edit-card') {
    if (!existing) throw new Error('Flashcard not found.')
    const updated: Flashcard = {
      id: existing.id, deckId: existing.deckId, question, answer,
      boxNumber: existing.boxNumber, nextReviewAtMs: existing.nextReviewAtMs,
    }
    return state.flashcards.map(card => card.id === action.id ? updated : card)
  }

  if (!state.decks.some(deck => deck.id === action.deckId)) throw new Error('Deck not found.')
  if (!isValidFlashcardId(action.id) || existing) throw new Error('Invalid or duplicate flashcard ID.')
  if (!Number.isFinite(action.now)) throw new Error('Invalid review time.')
  return [...state.flashcards, {
    id: action.id, deckId: action.deckId, question, answer,
    boxNumber: 1, nextReviewAtMs: action.now,
  }]
}

function recordAnswer(state: AppState, action: Extract<DeckAction, { type: 'record-answer' }>): AppState {
  const session = state.studySession
  if (!session || session.id !== action.sessionId
      || getCurrentCardId(session) !== action.flashcardId) {
    throw new Error('This flashcard is no longer the current study card.')
  }
  const card = state.flashcards.find(card => card.id === action.flashcardId && card.deckId === session.deckId)
  if (!card || !Number.isFinite(action.now)) throw new Error('Invalid study answer.')
  if (session.mode === 'timed' && (action.deadline === undefined || !Number.isFinite(action.deadline))) {
    throw new Error('Invalid timed study deadline.')
  }
  const outcome = session.mode === 'timed' && action.deadline !== undefined && hasExpired(action.deadline, action.now)
    ? 'timeout' : action.outcome
  const review = scheduleReview(card.boxNumber, outcome, action.now, state.settings)
  const answerHistory: StudyAnswer[] = [...session.answerHistory.slice(0, getAnsweredCount(session)), {
    flashcardId: card.id, outcome, previousBox: card.boxNumber,
    previousNextReviewAtMs: card.nextReviewAtMs, nextBox: review.boxNumber, nextReviewAtMs: review.nextReviewAtMs,
  }]
  const updatedSession = { ...session, answerHistory, undoNumber: 0 }
  const finished = answerHistory.length === session.flashcardIds.length
  return {
    ...state,
    flashcards: state.flashcards.map(item => item.id === card.id ? { ...item, ...review } : item),
    studySession: finished ? null : updatedSession,
    ...(finished ? { undoFloor: undefined, studyResults: getStudyResults(updatedSession, action.now) } : {}),
  }
}

function changeAnswer(state: AppState, action: Extract<DeckAction, { type: 'undo-answer' | 'redo-answer' }>): AppState {
  const session = state.studySession
  if (!session || session.mode !== 'regular' || session.id !== action.sessionId
      || getCurrentCardId(session) !== action.flashcardId) throw new Error('Answer history is unavailable.')
  const undo = action.type === 'undo-answer'
  const answered = getAnsweredCount(session)
  if (undo ? !canUndoAnswer(session, state.undoFloor) : !canRedoAnswer(session)) {
    throw new Error('There is no answer to undo or redo.')
  }
  const answer = session.answerHistory[undo ? answered - 1 : answered]
  const review = undo
    ? { boxNumber: answer.previousBox, nextReviewAtMs: answer.previousNextReviewAtMs }
    : { boxNumber: answer.nextBox, nextReviewAtMs: answer.nextReviewAtMs }
  return {
    ...state,
    flashcards: state.flashcards.map(card => card.id === answer.flashcardId ? { ...card, ...review } : card),
    studySession: { ...session, undoNumber: session.undoNumber + (undo ? 1 : -1) },
  }
}
