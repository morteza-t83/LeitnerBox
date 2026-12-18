import type { AppState } from './deckReducer'

export function removeDecks(state: AppState, ids: ReadonlySet<string>): AppState {
  return {
    ...state,
    decks: state.decks.filter(deck => !ids.has(deck.id)),
    flashcards: state.flashcards.filter(card => !ids.has(card.deckId)),
    ...(state.studySession && ids.has(state.studySession.deckId) ? { studySession: null, undoFloor: undefined } : {}),
  }
}
