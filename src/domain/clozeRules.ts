import type { Cloze, ClozeSource } from './Cloze'
import type { Flashcard } from './Flashcard'

function parseClozeParts(sourceText: string): string[] {
  const parts = sourceText.split(/\[\[([\s\S]*?)\]\]/)
  if (parts.length === 1 || parts.some(part => part.includes('[[') || part.includes(']]'))) {
    throw new Error('Enter one or more complete blanks using [[text]].')
  }

  const blanks = parts.filter((_, index) => index % 2 === 1)
  if (blanks.some(blank => !blank.trim())) throw new Error('Each blank must contain text.')
  return parts
}

export function createClozeCards(cloze: Cloze, deckId: string, now: number): Flashcard[] {
  const parts = parseClozeParts(cloze.sourceText)
  const blanks = parts.filter((_, index) => index % 2 === 1)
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

export function getCloze(card: Flashcard): Cloze | undefined {
  if (!('cloze' in card) || typeof card.cloze !== 'object' || card.cloze === null) return undefined
  const { cloze } = card
  if ('id' in cloze && typeof cloze.id === 'string'
      && 'sourceText' in cloze && typeof cloze.sourceText === 'string') {
    return { id: cloze.id, sourceText: cloze.sourceText }
  }
}

export function editClozeCards(cloze: Cloze, deckId: string, now: number,
  retainedCandidates: Flashcard[], existingIds: Set<string>): Flashcard[] {
  const remaining = [...retainedCandidates]
  let nextIndex = 0
  return createClozeCards(cloze, deckId, now).map(card => {
    const index = remaining.findIndex(previous => previous.answer === card.answer)
    const previous = index < 0 ? undefined : remaining.splice(index, 1)[0]
    let id = previous?.id
    if (!id) {
      do {
        id = `${cloze.id}:${nextIndex++}`
      } while (existingIds.has(id))
      existingIds.add(id)
    }
    const clozeSource: ClozeSource = { id, clozeId: cloze.id, flashcardId: id, clozeBlank: card.answer }
    return { ...card, id, cloze, clozeSource,
      boxNumber: previous?.boxNumber ?? card.boxNumber,
      nextReviewAtMs: previous?.nextReviewAtMs ?? card.nextReviewAtMs }
  })
}

export function hasValidClozeMetadata(card: object): boolean {
  if (!('cloze' in card) && !('clozeSource' in card)) return true
  if (!('cloze' in card) || !('clozeSource' in card)) return false
  if (!('id' in card) || typeof card.id !== 'string' || !('answer' in card) || !('question' in card)) return false
  const { cloze, clozeSource } = card
  if (typeof cloze !== 'object' || cloze === null || !('id' in cloze)
      || typeof cloze.id !== 'string' || !cloze.id.trim()
      || !('sourceText' in cloze) || typeof cloze.sourceText !== 'string') return false
  if (typeof clozeSource !== 'object' || clozeSource === null
      || !('id' in clozeSource) || clozeSource.id !== card.id
      || !('clozeId' in clozeSource) || clozeSource.clozeId !== cloze.id
      || !('flashcardId' in clozeSource) || clozeSource.flashcardId !== card.id
      || !('clozeBlank' in clozeSource) || clozeSource.clozeBlank !== card.answer) return false
  try {
    const parts = parseClozeParts(cloze.sourceText)
    const prefix = `${cloze.id}:`
    if (!card.id.startsWith(prefix)) return false
    const index = Number(card.id.slice(prefix.length))
    if (!Number.isSafeInteger(index) || index < 0 || card.id !== `${prefix}${index}`) return false
    return parts.some((part, blankIndex) => blankIndex % 2 === 1 && part === card.answer
      && parts.map((text, partIndex) => partIndex === blankIndex ? '____' : text).join('') === card.question)
  } catch {
    return false
  }
}
