import { useState } from 'react'
import type { FormEvent } from 'react'

interface DeckFormProps {
  initialName: string
  submitLabel: string
  error: string | null
  onSubmit: (name: string) => void
  onCancel: () => void
}

export function DeckForm({ initialName, submitLabel, error, onSubmit, onCancel }: DeckFormProps) {
  const [name, setName] = useState(initialName)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(name)
  }

  return (
    <form className="deck-form" onSubmit={submit}>
      <label htmlFor="deck-name">Deck name</label>
      <input id="deck-name" value={name} onChange={event => setName(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? 'deck-error' : undefined} />
      {error && <p id="deck-error" role="alert" className="error">{error}</p>}
      <div className="actions">
        <button type="submit">{submitLabel}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
