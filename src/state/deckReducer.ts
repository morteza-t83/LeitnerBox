import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import type { StudySession } from '../domain/StudySession'
import type { Settings } from '../domain/Settings'
import { isCardText, isValidFlashcardId } from '../domain/flashcardRules'
import { isValidDeckId, isValidDeckName } from '../domain/deckRules'

export interface AppState {
  decks: Deck[]
  flashcards: Flashcard[]
  settings: Settings
  studySession?: StudySession | null
}

export const initialState: AppState = { decks: [], flashcards: [], settings: { testMode: false } }

export type DeckAction =
  | { type: 'create'; id: string; name: string }
  | { type: 'rename'; id: string; name: string }
  | { type: 'delete'; id: string }
  | { type: 'add-card'; id: string; deckId: string; question: string; answer: string; now: number }
  | { type: 'edit-card'; id: string; question: string; answer: string }
  | { type: 'remove-card'; id: string }
  | { type: 'set-test-mode'; testMode: boolean }

export function deckReducer(state: AppState, action: DeckAction): AppState {
  if (action.type === 'set-test-mode') {
    return { ...state, settings: { ...state.settings, testMode: action.testMode } }
  }
  if (action.type === 'delete') {
    if (!state.decks.some(deck => deck.id === action.id)) throw new Error('Deck not found.')
    return {
      ...state,
      decks: state.decks.filter(deck => deck.id !== action.id),
      flashcards: state.flashcards.filter(card => card.deckId !== action.id),
      ...(state.studySession?.deckId === action.id ? { studySession: null } : {}),
    }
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
    return state.flashcards.filter(card => card.id !== action.id)
  }

  const question = action.question.trim()
  const answer = action.answer.trim()
  if (!isCardText(question) || !isCardText(answer)) {
    throw new Error('Enter both a question and an answer.')
  }
  if (action.type === 'edit-card') {
    if (!existing) throw new Error('Flashcard not found.')
    return state.flashcards.map(card => card.id === action.id ? { ...card, question, answer } : card)
  }

  if (!state.decks.some(deck => deck.id === action.deckId)) throw new Error('Deck not found.')
  if (!isValidFlashcardId(action.id) || existing) throw new Error('Invalid or duplicate flashcard ID.')
  if (!Number.isFinite(action.now)) throw new Error('Invalid review time.')
  return [...state.flashcards, {
    id: action.id, deckId: action.deckId, question, answer,
    boxNumber: 1, nextReviewAtMs: action.now,
  }]
}
