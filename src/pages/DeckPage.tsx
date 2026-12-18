import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { DeckForm } from '../components/DeckForm'
import { useDecks } from '../state/DeckContext'

export function DeckPage() {
  const { deckId } = useParams()
  const { state, dispatch } = useDecks()
  const [renaming, setRenaming] = useState(false)
  const deck = state.decks.find(item => item.id === deckId)

  if (!deck) return <section><h1>Deck not found</h1><Link to="/decks">Back to decks</Link></section>

  return (
    <section>
      <Link to="/decks">Back to decks</Link>
      <div className="heading">
        <h1>{deck.name}</h1>
        {!renaming && <button className="secondary" onClick={() => setRenaming(true)}>Rename deck</button>}
      </div>
      {renaming && (
        <DeckForm key={deck.id} initialName={deck.name} submitLabel="Save name" onCancel={() => setRenaming(false)}
          onSubmit={name => {
            dispatch({ type: 'rename', id: deck.id, name })
            setRenaming(false)
          }}
        />
      )}
      <p className="due">0 due for review</p>
      <h2>Flashcards</h2>
      <p className="empty">This deck is empty. Add your first flashcard when flashcard management is available.</p>
    </section>
  )
}
