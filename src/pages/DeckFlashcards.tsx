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
        {!adding && !selected && <div className="actions">
          <button onClick={() => { setError(null); setAdding('regular') }}>Add flashcard</button>
          <button onClick={() => { setError(null); setAdding('cloze') }}>Add cloze flashcards</button>
        </div>}
      </div>
      {(adding === 'cloze' || selectedCloze) && <ClozeForm key={selected?.id ?? 'new-cloze'}
        initialSourceText={selectedCloze?.sourceText} submitLabel={selectedCloze ? 'Save cloze sentence' : undefined} error={error} onCancel={closeForm} onSubmit={sourceText => {
        const problem = selectedCloze
          ? dispatch({ type: 'edit-cloze', id: selectedCloze.id, deckId, sourceText, now: Date.now() })
          : dispatch({ type: 'add-cloze', id: crypto.randomUUID(), deckId, sourceText, now: Date.now() })
        setError(problem)
        if (!problem) closeForm()
      }} />}
      {(adding === 'regular' || (selected && !selectedCloze)) && (
        <FlashcardForm key={selected?.id ?? 'new'}
          initialQuestion={selected?.question ?? ''}
          initialAnswer={selected?.answer ?? ''}
          submitLabel={selected ? 'Save flashcard' : 'Add flashcard'}
          error={error}
          onCancel={closeForm}
          onSubmit={(question, answer) => {
            const problem = selected
              ? dispatch({ type: 'edit-card', id: selected.id, question, answer })
              : dispatch({ type: 'add-card', id: crypto.randomUUID(), deckId, question, answer, now: Date.now() })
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
              <div className="actions">
                <button className="secondary" disabled={Boolean(adding || selected)} onClick={() => { setError(null); setEditing(card.id) }}>{getCloze(card) ? 'Edit cloze sentence' : 'Edit flashcard'}</button>
                <button className="secondary" disabled={Boolean(adding || selected)} onClick={() => {
                  setError(dispatch({ type: 'remove-card', id: card.id }))
                }}>Remove flashcard</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
