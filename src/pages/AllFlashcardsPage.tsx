import { useState } from 'react'
import { filterFlashcards, isDue } from '../domain/flashcardRules'
import type { ReviewStatusFilter } from '../domain/flashcardRules'
import { useDecks } from '../state/DeckContext'

export function AllFlashcardsPage() {
  const { state, now } = useDecks()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ReviewStatusFilter>('all')
  const cards = filterFlashcards(state.flashcards, query, status, now)
  const deckNames = new Map(state.decks.map(deck => [deck.id, deck.name]))

  return (
    <section>
      <h1>All Flashcards</h1>
      <div className="flashcard-filters">
        <label>
          Search flashcards
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search question or answer" />
        </label>
        <label>
          Review status
          <select value={status} onChange={event => {
            const value = event.target.value
            if (value === 'all' || value === 'due' || value === 'not-due') setStatus(value)
          }}>
            <option value="all">All</option>
            <option value="due">Due</option>
            <option value="not-due">Not Due</option>
          </select>
        </label>
      </div>
      {cards.length === 0 ? <p className="empty" role="status">No flashcards match your search and filter.</p> : (
        <ul className="deck-list">
          {cards.map(card => (
            <li className="flashcard-row" key={card.id}>
              <p><strong>Question</strong> {card.question}</p>
              <p><strong>Answer</strong> {card.answer}</p>
              <p><strong>Deck</strong> {deckNames.get(card.deckId)}</p>
              <p className="due">{isDue(card, now) ? 'Due' : 'Not Due'}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
