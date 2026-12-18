import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getEarliestReview } from '../domain/studyRules'
import { useDecks } from '../state/DeckContext'

export function StudyStart({ deckId }: { deckId: string }) {
  const { state, now, dispatch } = useDecks()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const earliest = getEarliestReview(state.flashcards, deckId)
  const hasDue = earliest !== null && earliest <= now
  return (
    <div className="study-start" hidden={!state.studySession && earliest === null}>
      {state.studySession && <p>
        {state.studySession.deckId !== deckId && 'You have an unfinished study session in another deck. '}
        <Link to="/study">Resume study</Link>
      </p>}
      {earliest !== null && !hasDue && <p className="empty">Next review {new Date(earliest).toLocaleString()}</p>}
      {!state.studySession && hasDue && <button onClick={() => {
        const problem = dispatch({ type: 'start-study', id: crypto.randomUUID(), deckId, now: Date.now() })
        setError(problem)
        if (!problem) navigate('/study')
      }}>Start study</button>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
