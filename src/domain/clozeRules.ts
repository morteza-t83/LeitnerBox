import type { Cloze, ClozeSource } from './Cloze'
import type { Flashcard } from './Flashcard'

export function createClozeCards(cloze: Cloze, deckId: string, now: number): Flashcard[] {
  const parts = cloze.sourceText.split(/\[\[([\s\S]*?)\]\]/)
  if (parts.length === 1 || parts.some(part => part.includes('[[') || part.includes(']]'))) {
    throw new Error('Enter one or more complete blanks using [[text]].')
  }

  const blanks = parts.filter((_, index) => index % 2 === 1)
  if (blanks.some(blank => !blank.trim())) throw new Error('Each blank must contain text.')

  return blanks.map((blank, index) => {
    const id = `${cloze.id}:${index}`
    const source: ClozeSource = { id, clozeId: cloze.id, flashcardId: id, clozeBlank: blank }
    const card = {
      id, deckId, question: parts.map((part, partIndex) => partIndex === index * 2 + 1 ? '____' : part).join(''),
      answer: blank, boxNumber: 1, nextReviewAtMs: now, cloze, clozeSource: source,
    } satisfies Flashcard & { cloze: Cloze; clozeSource: ClozeSource }
    return card
  })
}
