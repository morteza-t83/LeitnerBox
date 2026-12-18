import type { Deck } from '../domain/Deck'
import type { Flashcard } from '../domain/Flashcard'

export function downloadDecks(decks: Deck[], flashcards: Flashcard[]): void {
  const json = JSON.stringify({ decks, flashcards }, null, 2)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'leitner-box.json'
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}
