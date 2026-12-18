import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { DeckForm } from '../components/DeckForm'
import { DeckFlashcards } from './DeckFlashcards'
import { StudyStart } from './StudyStart'
import { getDeckCounts } from '../domain/flashcardRules'
import { useDecks } from '../state/DeckContext'

export function DeckPage() {
  const { deckId } = useParams()
  const navigate = useNavigate()
  const { state, now, dispatch } = useDecks()
  const [renaming, setRenaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const deck = state.decks.find(item => item.id === deckId)

  if (!deck) return <section><h1>Deck not found</h1><Link className="action-link secondary" to="/decks">Back to decks</Link></section>

  return (
    <section>
      <Link className="action-link secondary" to="/decks">Back to decks</Link>
      <div className="heading">
        <h1>{deck.name}</h1>
        {!renaming && (
          <div className="actions">
            <button className="secondary" onClick={() => {
              setError(null)
              setRenaming(true)
            }}>Rename deck</button>
            <button className="danger" onClick={() => {
              if (!window.confirm(`Delete “${deck.name}” and all its flashcards and unfinished study session?`)) return
              const problem = dispatch({ type: 'delete', id: deck.id })
              setError(problem)
              if (!problem) navigate('/decks', { replace: true })
            }}>Delete deck</button>
          </div>
        )}
      </div>
      {renaming && (
        <DeckForm key={deck.id} initialName={deck.name} submitLabel="Save name" error={error} onCancel={() => {
          setRenaming(false)
          setError(null)
        }}
          onSubmit={name => {
            const problem = dispatch({ type: 'rename', id: deck.id, name })
            setError(problem)
            if (!problem) setRenaming(false)
          }}
        />
      )}
      {!renaming && error && <p className="error" role="alert">{error}</p>}
      <p className="due">{getDeckCounts(state.flashcards, deck.id, now).due} due for review</p>
      <StudyStart key={`study-${deck.id}`} deckId={deck.id} />
      {state.flashcards.some(card => card.deckId === deck.id) && (
        <Link className="action-link secondary" to={`/decks/${deck.id}/exam`}>Start written exam</Link>
      )}
      <DeckFlashcards key={deck.id} deckId={deck.id} />
    </section>
  )
}
