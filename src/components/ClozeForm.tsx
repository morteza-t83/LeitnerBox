import { useState } from 'react'

export function ClozeForm({ initialSourceText = '', submitLabel = 'Create cloze flashcards', error, onSubmit, onCancel }: {
  initialSourceText?: string
  submitLabel?: string
  error: string | null
  onSubmit: (sourceText: string) => void
  onCancel: () => void
}) {
  const [sourceText, setSourceText] = useState(initialSourceText)

  return (
    <form className="deck-form" onSubmit={event => {
      event.preventDefault()
      onSubmit(sourceText)
    }}>
      <label htmlFor="cloze-text">Cloze sentence</label>
      <p>Enclose each blank in double brackets, for example: The [[Earth]] orbits the [[Sun]].</p>
      <textarea id="cloze-text" value={sourceText} onChange={event => setSourceText(event.target.value)} />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button type="submit">{submitLabel}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
