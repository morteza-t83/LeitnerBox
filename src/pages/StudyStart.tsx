import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getEarliestReview, timedCardSeconds } from '../domain/studyRules'
import { useDecks } from '../state/DeckContext'

export function StudyStart({ deckId }: { deckId: string }) {
  const { state, now, dispatch } = useDecks()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [timed, setTimed] = useState(false)
  const earliest = getEarliestReview(state.flashcards, deckId)
  const hasDue = earliest !== null && earliest <= now
  return (
    <div className="study-start" hidden={!state.studySession && earliest === null}>
      {state.studySession && <p>
        {state.studySession.deckId !== deckId && 'You have an unfinished study session in another deck. '}
        <Link className="action-link" to="/study">Resume study</Link>
      </p>}
      {earliest !== null && !hasDue && <p className="empty">Next review {new Date(earliest).toLocaleString()}</p>}
      {!state.studySession && hasDue && <div className="actions">
        <label className="settings-toggle">
          <input type="checkbox" checked={timed} onChange={event => setTimed(event.target.checked)} />
          Timed mode ({timedCardSeconds} seconds per card)
        </label>
        <button onClick={() => {
          const problem = dispatch({ type: 'start-study', id: crypto.randomUUID(), deckId, now: Date.now(), mode: timed ? 'timed' : 'regular' })
          setError(problem)
          if (!problem) navigate('/study')
        }}>Start study</button>
      </div>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
