import { useState } from 'react'
import { Link } from 'react-router'
import { DeckForm } from '../components/DeckForm'
import { useDecks } from '../state/DeckContext'

export function DeckListPage() {
  const { state, dispatch } = useDecks()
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
          {state.decks.map(deck => (
            <li key={deck.id}>
              <Link className="deck-row" to={'/decks/' + encodeURIComponent(deck.id) + '/cards'}>
                <strong>{deck.name}</strong>
                <span>0 flashcards</span>
                <span className="due">0 due</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
