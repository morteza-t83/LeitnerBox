import { useState } from 'react'
import { FlashcardForm } from '../components/FlashcardForm'
import { ClozeForm } from '../components/ClozeForm'
import { getCloze } from '../domain/clozeRules'
import { useDecks } from '../state/DeckContext'

export function DeckFlashcards({ deckId }: { deckId: string }) {
  const { state, dispatch } = useDecks()
  const cards = state.flashcards.filter(card => card.deckId === deckId)
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState<'regular' | 'cloze' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const selected = cards.find(card => card.id === editing)

  const selectedCloze = selected && getCloze(selected)

  function closeForm() {
    setAdding(null)
    setEditing(null)
    setError(null)
  }

  return (
    <>
      <div className="heading">
        <h2>Flashcards</h2>
        <div className="actions">
          <button disabled={Boolean(adding || selected)} onClick={() => { setError(null); setAdding('regular') }}>Add flashcard</button>
          <button className="secondary" disabled={Boolean(adding || selected)} onClick={() => { setError(null); setAdding('cloze') }}>Add cloze flashcards</button>
        </div>
      </div>
      {adding === 'cloze' && <ClozeForm error={error} onCancel={closeForm} onSubmit={sourceText => {
        const problem = dispatch({ type: 'add-cloze', id: crypto.randomUUID(), deckId, sourceText, now: Date.now() })
        setError(problem)
        if (!problem) closeForm()
      }} />}
      {adding === 'regular' && (
        <FlashcardForm initialQuestion="" initialAnswer="" submitLabel="Add flashcard" error={error} onCancel={closeForm}
          onSubmit={(question, answer) => {
            const problem = dispatch({ type: 'add-card', id: crypto.randomUUID(), deckId, question, answer, now: Date.now() })
            setError(problem)
            if (!problem) closeForm()
          }}
        />
      )}
      {!adding && !selected && error && <p className="error" role="alert">{error}</p>}
      {cards.length === 0 ? <p className="empty">This deck is empty. Add your first flashcard.</p> : (
        <ul className="deck-list">
          {cards.map(card => (
            <li className="flashcard-row" key={card.id}>
              <p><strong>Question</strong> {card.question}</p>
              <p><strong>Answer</strong> {card.answer}</p>
              <p className="due">Box {card.boxNumber}</p>
              {card.id === editing ? <div className="inline-edit">
                {selectedCloze ? (
                  <ClozeForm initialSourceText={selectedCloze.sourceText} submitLabel="Save cloze sentence" error={error}
                    onCancel={closeForm} onSubmit={sourceText => {
                      const problem = dispatch({ type: 'edit-cloze', id: selectedCloze.id, deckId, sourceText, now: Date.now() })
                      setError(problem)
                      if (!problem) closeForm()
                    }}
                  />
                ) : (
                  <FlashcardForm initialQuestion={card.question} initialAnswer={card.answer} submitLabel="Save flashcard"
                    error={error} onCancel={closeForm} onSubmit={(question, answer) => {
                      const problem = dispatch({ type: 'edit-card', id: card.id, question, answer })
                      setError(problem)
                      if (!problem) closeForm()
                    }}
                  />
                )}
              </div> : <div className="actions">
                <button className="secondary" disabled={Boolean(adding || selected)} onClick={() => { setError(null); setEditing(card.id) }}>{getCloze(card) ? 'Edit cloze sentence' : 'Edit flashcard'}</button>
                <button className="danger" disabled={Boolean(adding || selected)} onClick={() => {
                  setError(dispatch({ type: 'remove-card', id: card.id }))
                }}>Remove flashcard</button>
              </div>}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
