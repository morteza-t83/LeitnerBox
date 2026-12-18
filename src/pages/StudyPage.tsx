import { useEffect, useEffectEvent, useState } from 'react'
import { Link } from 'react-router'
import type { Flashcard } from '../domain/Flashcard'
import type { StudySession } from '../domain/StudySession'
import { canRedoAnswer, canUndoAnswer, getAnsweredCount, getCurrentCardId, getSecondsRemaining, getStudyCounts, hasExpired, timedCardSeconds, timedWarningSeconds } from '../domain/studyRules'
import type { getStudyResults, RegularOutcome } from '../domain/studyRules'
import { useDecks } from '../state/DeckContext'
import { StudyResults } from './StudyResults'
import { createStudyDeadlineTracker } from './studyDeadline'

// Route changes reuse this tracker. A full page reload creates a new one.
const deadlineFor = createStudyDeadlineTracker()

export function StudyPage() {
  const { state } = useDecks()
  const [results, setResults] = useState<ReturnType<typeof getStudyResults> | null>(null)
  const session = state.studySession
  if (!session && results) return <StudyResults results={results} />
  if (!session) return (
    <section>
      <h1>No unfinished study session</h1>
      <Link className="action-link secondary" to="/decks">Back to decks</Link>
    </section>
  )
  const deck = state.decks.find(deck => deck.id === session.deckId)
  const card = state.flashcards.find(card => card.id === getCurrentCardId(session))
  if (!deck || !card) return <p role="alert">Could not restore the current study card. <Link className="action-link secondary" to="/decks">Back to decks</Link></p>
  return (
    <section className="study-page">
      <h1>Study {deck.name}</h1>
      <StudyCard key={`${session.id}:${card.id}`} session={session} card={card} onFinish={setResults} />
    </section>
  )
}

function StudyCard({ session, card, onFinish }: {
  session: StudySession; card: Flashcard; onFinish: (results: ReturnType<typeof getStudyResults>) => void
}) {
  const { state, dispatch } = useDecks()
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deadline] = useState(() => session.mode === 'timed' ? deadlineFor(session.id, card.id, Date.now()) : undefined)
  const [seconds, setSeconds] = useState(() => deadline === undefined ? timedCardSeconds : getSecondsRemaining(deadline, Date.now()))
  const warning = seconds <= timedWarningSeconds
  const { total, correct, incorrect } = getStudyCounts(session)
  const answered = getAnsweredCount(session)

  function grade(outcome: RegularOutcome) {
    const now = Date.now()
    if (!revealed && (deadline === undefined || !hasExpired(deadline, now))) return
    const problem = dispatch({ type: 'record-answer', sessionId: session.id, flashcardId: card.id, outcome, now, deadline }, onFinish)
    setError(problem)
  }

  const expire = useEffectEvent(() => grade('incorrect'))

  useEffect(() => {
    if (deadline === undefined) return
    let expired = false
    const refresh = () => {
      if (expired) return
      const remaining = getSecondsRemaining(deadline, Date.now())
      setSeconds(remaining)
      if (remaining === 0) {
        expired = true
        expire()
      }
    }
    const interval = window.setInterval(refresh, 200)
    const timeout = window.setTimeout(refresh, Math.max(0, deadline - Date.now()))
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    refresh()
    return () => {
      window.clearInterval(interval)
      window.clearTimeout(timeout)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [deadline])

  return (
    <>
      <div className="study-progress" aria-live="polite">
        <strong>Card {answered + 1} of {total}</strong>
        <span>Correct {correct}</span>
        <span>Incorrect {incorrect}</span>
      </div>
      {deadline !== undefined && <p role="timer" className={warning ? 'study-timer warning' : 'study-timer'}>
        {warning && 'Time running out · '}{seconds}s remaining
      </p>}
      <div className="study-card">
        <h2>Question</h2>
        <p>{card.question}</p>
        {revealed && <div className="study-answer"><h2>Answer</h2><p>{card.answer}</p></div>}
      </div>
      <div className="study-controls">
        {deadline !== undefined && seconds === 0 ? <button onClick={() => grade('incorrect')}>Retry recording timeout</button> : revealed ? <>
          <button onClick={() => grade('correct')}>I knew it</button>
          <button className="secondary" onClick={() => grade('incorrect')}>I didn’t know it</button>
        </> : <button onClick={() => setRevealed(true)}>Reveal answer</button>}
      </div>
      <div className="study-controls">
        <button className="secondary" disabled={!canUndoAnswer(session, state.undoFloor)} onClick={() => {
          setError(dispatch({ type: 'undo-answer', sessionId: session.id, flashcardId: card.id }))
        }}>Undo answer</button>
        <button className="secondary" disabled={!canRedoAnswer(session)} onClick={() => {
          setError(dispatch({ type: 'redo-answer', sessionId: session.id, flashcardId: card.id }))
        }}>Redo answer</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="danger" onClick={() => {
        const problem = dispatch({ type: 'end-study', sessionId: session.id, flashcardId: card.id, deadline, now: Date.now() }, onFinish)
        setError(problem)
      }}>End session</button>
    </>
  )
}
