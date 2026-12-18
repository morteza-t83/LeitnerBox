import { useState } from 'react'
import type { FormEvent } from 'react'

interface FlashcardFormProps {
  initialQuestion: string
  initialAnswer: string
  submitLabel: string
  error: string | null
  onSubmit: (question: string, answer: string) => void
  onCancel: () => void
}

export function FlashcardForm({ initialQuestion, initialAnswer, submitLabel, error, onSubmit, onCancel }: FlashcardFormProps) {
  const [question, setQuestion] = useState(initialQuestion)
  const [answer, setAnswer] = useState(initialAnswer)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(question, answer)
  }

  return (
    <form className="deck-form" onSubmit={submit}>
      <label htmlFor="card-question">Question</label>
      <textarea id="card-question" value={question} onChange={event => setQuestion(event.target.value)} />
      <label htmlFor="card-answer">Answer</label>
      <textarea id="card-answer" value={answer} onChange={event => setAnswer(event.target.value)} />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button type="submit">{submitLabel}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
