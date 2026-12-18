import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getDueCards } from '../domain/studyRules'
import { useDecks } from '../state/DeckContext'

export function StudyStart({ deckId }: { deckId: string }) {
  const { state, now, dispatch } = useDecks()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const cards = state.flashcards.filter(card => card.deckId === deckId)
  const due = getDueCards(cards, deckId, now)

  if (state.studySession) return (
    <p className="study-start">
      {state.studySession.deckId !== deckId && 'You have an unfinished study session in another deck. '}
      <Link to="/study">Resume study</Link>
    </p>
  )
  if (!cards.length) return null // The flashcard list provides the add-card prompt.
  if (!due.length) {
    const earliest = cards.reduce((first, card) => Math.min(first, card.nextReviewAtMs), Infinity)
    return <p className="empty">Next review {new Date(earliest).toLocaleString()}</p>
  }
  return (
    <div className="study-start">
      <button onClick={() => {
        const problem = dispatch({ type: 'start-study', id: crypto.randomUUID(), deckId, now: Date.now() })
        setError(problem)
        if (!problem) navigate('/study')
      }}>Start study</button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
