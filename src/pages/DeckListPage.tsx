import { useState } from 'react'
import { Link } from 'react-router'
import { DeckForm } from '../components/DeckForm'
import { getDeckCounts } from '../domain/flashcardRules'
import { useDecks } from '../state/DeckContext'

export function DeckListPage() {
  const { state, now, dispatch } = useDecks()
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <section>
      <div className="heading">
        <h1>Decks</h1>
        {!creating && <button onClick={() => {
          setError(null)
          setCreating(true)
        }}>New deck</button>}
      </div>
      {creating && (
        <DeckForm initialName="" submitLabel="Create deck" error={error} onCancel={() => setCreating(false)}
          onSubmit={name => {
            const problem = dispatch({ type: 'create', id: crypto.randomUUID(), name })
            setError(problem)
            if (!problem) setCreating(false)
          }}
        />
      )}
      {state.decks.length === 0 ? (
        <p className="empty">No decks yet. Create a deck to get started.</p>
      ) : (
        <ul className="deck-list">
          {state.decks.map(deck => {
            const counts = getDeckCounts(state.flashcards, deck.id, now)
            return (
              <li key={deck.id}>
                <Link className="deck-row" to={'/decks/' + encodeURIComponent(deck.id) + '/cards'}>
                  <strong>{deck.name}</strong>
                  <span>{counts.total} flashcards</span>
                  <span className="due">{counts.due} due</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
