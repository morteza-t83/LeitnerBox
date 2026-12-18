import { useState } from 'react'
import { Link } from 'react-router'
import type { Flashcard } from '../domain/Flashcard'
import type { StudySession } from '../domain/StudySession'
import { getAnsweredCount, getCurrentCardId, getStudyCounts } from '../domain/studyRules'
import type { RegularOutcome } from '../domain/studyRules'
import { useDecks } from '../state/DeckContext'

export function StudyPage() {
  const { state } = useDecks()
  const [finished, setFinished] = useState(false)
  const session = state.studySession
  if (!session) return (
    <section>
      <h1>{finished ? 'Study session ended' : 'No unfinished study session'}</h1>
      <Link to="/decks">Back to decks</Link>
    </section>
  )
  const deck = state.decks.find(deck => deck.id === session.deckId)
  const card = state.flashcards.find(card => card.id === getCurrentCardId(session))
  if (!deck || !card) return <p role="alert">Could not restore the current study card. <Link to="/decks">Back to decks</Link></p>
  return (
    <section className="study-page">
      <h1>Study {deck.name}</h1>
      <StudyCard key={`${session.id}:${card.id}`} session={session} card={card} onFinish={() => setFinished(true)} />
    </section>
  )
}

function StudyCard({ session, card, onFinish }: { session: StudySession; card: Flashcard; onFinish: () => void }) {
  const { dispatch } = useDecks()
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { total, correct, incorrect } = getStudyCounts(session)
  const answered = getAnsweredCount(session)

  function grade(outcome: RegularOutcome) {
    if (!revealed) return
    const problem = dispatch({ type: 'record-answer', sessionId: session.id, flashcardId: card.id, outcome, now: Date.now() })
    setError(problem)
    if (!problem && answered + 1 === total) onFinish()
  }

  return (
    <>
      <div className="study-progress" aria-live="polite">
        <strong>Card {answered + 1} of {total}</strong>
        <span>Correct {correct}</span>
        <span>Incorrect {incorrect}</span>
      </div>
      <div className="study-card">
        <h2>Question</h2>
        <p>{card.question}</p>
        {revealed && <div className="study-answer"><h2>Answer</h2><p>{card.answer}</p></div>}
      </div>
      <div className="study-controls">
        {revealed ? <>
          <button onClick={() => grade('correct')}>I knew it</button>
          <button className="secondary" onClick={() => grade('incorrect')}>I didn’t know it</button>
        </> : <button onClick={() => setRevealed(true)}>Reveal answer</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="danger" onClick={() => {
        const problem = dispatch({ type: 'end-study', sessionId: session.id })
        setError(problem)
        if (!problem) onFinish()
      }}>End session</button>
    </>
  )
}
