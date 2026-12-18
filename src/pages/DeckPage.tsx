import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { DeckForm } from '../components/DeckForm'
import { DeckFlashcards } from './DeckFlashcards'
import { getDeckCounts } from '../domain/flashcardRules'
import { useDecks } from '../state/DeckContext'

export function DeckPage() {
  const { deckId } = useParams()
  const { state, now, dispatch } = useDecks()
  const [renaming, setRenaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const deck = state.decks.find(item => item.id === deckId)

  if (!deck) return <section><h1>Deck not found</h1><Link to="/decks">Back to decks</Link></section>

  return (
    <section>
      <Link to="/decks">Back to decks</Link>
      <div className="heading">
        <h1>{deck.name}</h1>
        {!renaming && <button className="secondary" onClick={() => {
          setError(null)
          setRenaming(true)
        }}>Rename deck</button>}
      </div>
      {renaming && (
        <DeckForm key={deck.id} initialName={deck.name} submitLabel="Save name" error={error} onCancel={() => setRenaming(false)}
          onSubmit={name => {
            const problem = dispatch({ type: 'rename', id: deck.id, name })
            setError(problem)
            if (!problem) setRenaming(false)
          }}
        />
      )}
      <p className="due">{getDeckCounts(state.flashcards, deck.id, now).due} due for review</p>
      <DeckFlashcards key={deck.id} deckId={deck.id} />
    </section>
  )
}
