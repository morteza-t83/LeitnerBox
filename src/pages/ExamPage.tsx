import { useState } from 'react'
import { Link, useParams } from 'react-router'
import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'
import type { WrittenExam } from '../domain/WrittenExam'
import { getExamCards, gradeExam } from '../domain/examRules'
import { useDecks } from '../state/DeckContext'
import { ExamResults } from './ExamResults'

export function ExamPage() {
  const { deckId } = useParams()
  const { state } = useDecks()
  const deck = state.decks.find(item => item.id === deckId)

  if (!deck) return <section><h1>Deck not found</h1><Link className="action-link secondary" to="/decks">Back to decks</Link></section>

  return (
    <section>
      <Link className="action-link secondary" to={`/decks/${deck.id}/cards`}>Back to deck</Link>
      <ExamForm key={deck.id} deck={deck} cards={getExamCards(state.flashcards, deck.id)} />
    </section>
  )
}

function ExamForm({ deck, cards }: { deck: Deck; cards: Flashcard[] }) {
  const [examCards] = useState(cards)
  const [results, setResults] = useState<ReturnType<typeof gradeExam> | null>(null)

  if (results) return <ExamResults results={results} />
  if (examCards.length === 0) return (
    <>
      <h1>Written exam: {deck.name}</h1>
      <p className="empty">Add flashcards to this deck before starting an exam.</p>
    </>
  )

  return (
    <>
      <h1>Written exam: {deck.name}</h1>
      <p>{examCards.length} questions</p>
      <form className="exam-form" onSubmit={event => {
        event.preventDefault()
        const formData = new FormData(event.currentTarget)
        const exam: WrittenExam = {
          id: crypto.randomUUID(), deckId: deck.id,
          flashcardIds: examCards.map(card => card.id),
          answers: examCards.map(card => ({
            id: crypto.randomUUID(), flashcardId: card.id,
            studentAnswer: String(formData.get(card.id) ?? ''),
          })),
        }
        setResults(gradeExam(examCards, exam))
      }}>
        {examCards.map((card, index) => (
          <label className="exam-question flashcard-row" key={card.id}>
            <p><strong>{index + 1}. </strong>{card.question}</p>
            <textarea name={card.id} placeholder="Your answer" />
          </label>
        ))}
        <button type="submit">Submit exam</button>
      </form>
    </>
  )
}
