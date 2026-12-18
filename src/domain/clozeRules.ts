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

function getBlanks(sourceText: string) {
  const parts = parseClozeParts(sourceText)
  return parts.flatMap((answer, index) => index % 2 === 0 ? [] : [{
    answer,
    question: parts.map((part, partIndex) => partIndex === index ? '____' : part).join(''),
    before: parts[index - 1], after: parts[index + 1],
  }])
}

function createCard(cloze: Cloze, deckId: string, id: string, question: string, answer: string, now: number, previous?: Flashcard): Flashcard {
  const clozeSource: ClozeSource = { id, clozeId: cloze.id, flashcardId: id, clozeBlank: answer }
  const card = { id, deckId, question, answer, cloze, clozeSource,
    boxNumber: previous?.boxNumber ?? 1, nextReviewAtMs: previous?.nextReviewAtMs ?? now,
  } satisfies Flashcard & { cloze: Cloze; clozeSource: ClozeSource }
  return card
}

export function createClozeCards(cloze: Cloze, deckId: string, now: number): Flashcard[] {
  return getBlanks(cloze.sourceText).map(({ question, answer }, index) =>
    createCard(cloze, deckId, `${cloze.id}:${index}`, question, answer, now))
}

export function getCloze(card: object): Cloze | undefined {
  if (!('cloze' in card) || typeof card.cloze !== 'object' || card.cloze === null) return undefined
  const { cloze } = card
  if ('id' in cloze && typeof cloze.id === 'string' && cloze.id.trim()
      && 'sourceText' in cloze && typeof cloze.sourceText === 'string') {
    return { id: cloze.id, sourceText: cloze.sourceText }
  }
}

export function editClozeCards(cloze: Cloze, deckId: string, now: number,
  previousCards: Flashcard[], existingIds: ReadonlySet<string>): Flashcard[] {
  const previousCloze = getCloze(previousCards[0])
  if (!previousCloze) throw new Error('Cloze sentence not found.')
  const oldBlanks = getBlanks(previousCloze.sourceText)
  const newBlanks = getBlanks(cloze.sourceText)
  const availableCards = [...previousCards]
  const oldCards = oldBlanks.map(blank => {
    const index = availableCards.findIndex(card => card.answer === blank.answer && card.question === blank.question)
    return index < 0 ? undefined : availableCards.splice(index, 1)[0]
  })
  const matches = new Map<number, number>()
  const used = new Set<number>()
  const sameBlankCount = oldBlanks.length === newBlanks.length
  function matchSamePositions() {
    newBlanks.forEach((blank, index) => {
      if (matches.has(index) || used.has(index) || blank.answer !== oldBlanks[index].answer) return
      matches.set(index, index)
      used.add(index)
    })
  }
  // When the whole answer sequence is unchanged, retain occurrence identity
  // even if the surrounding text now resembles another duplicate blank.
  if (sameBlankCount && newBlanks.every((blank, index) => blank.answer === oldBlanks[index].answer)) {
    matchSamePositions()
  }
  function matchRemaining(isMatch: (previous: typeof oldBlanks[number], blank: typeof newBlanks[number]) => boolean) {
    newBlanks.forEach((blank, index) => {
      if (matches.has(index)) return
      const oldIndex = oldBlanks.findIndex((previous, candidate) => !used.has(candidate) && isMatch(previous, blank))
      if (oldIndex < 0) return
      matches.set(index, oldIndex)
      used.add(oldIndex)
    })
  }

  if (!sameBlankCount) {
    // An inserted or removed blank may shift neighboring unchanged answers.
    matchRemaining((previous, blank) => previous.answer === blank.answer
      && previous.before === blank.before && previous.after === blank.after)
    matchRemaining((previous, blank) => previous.answer === blank.answer
      && (previous.before === blank.before || previous.after === blank.after))
  }

  // A location with both surrounding fragments intact can contain a replacement
  // answer, even when other blanks were inserted or removed elsewhere.
  matchRemaining((previous, blank) => previous.before === blank.before && previous.after === blank.after)

  // Equal blank counts can also result from removing and inserting occurrences
  // in the same edit. Match shifted answers after reserving replaced locations.
  if (sameBlankCount) {
    matchRemaining((previous, blank) => previous.answer === blank.answer
      && (previous.before === blank.before || previous.after === blank.after))
    matchSamePositions()
  }
  // Preserve unclaimed answers when edits also changed their surrounding text.
  matchRemaining((previous, blank) => previous.answer === blank.answer)
  const allocatedIds = new Set(existingIds)
  let nextIndex = 0
  return newBlanks.flatMap(({ question, answer }, index) => {
    const oldIndex = matches.get(index)
    const unchanged = oldIndex !== undefined && oldBlanks[oldIndex].answer === answer
    const previous = unchanged ? oldCards[oldIndex] : undefined
    // An individually removed or converted card stays removed when its blank is retained.
    if (unchanged && !previous) return []
    let id = previous?.id
    if (!id) {
      do {
        id = `${cloze.id}:${nextIndex++}`
      } while (allocatedIds.has(id))
      allocatedIds.add(id)
    }
    return [createCard(cloze, deckId, id, question, answer, now, previous)]
  })
}

export function hasValidClozeGroups(cards: Flashcard[]): boolean {
  const groups = new Map<string, { cloze: Cloze; blanks: ReturnType<typeof getBlanks> }>()
  for (const card of cards) {
    const cloze = getCloze(card)
    if (!cloze) continue
    const key = JSON.stringify([card.deckId, cloze.id])
    let group = groups.get(key)
    if (!group) {
      group = { cloze, blanks: getBlanks(cloze.sourceText) }
      groups.set(key, group)
    }
    if (group.cloze.sourceText !== cloze.sourceText) return false
    const index = group.blanks.findIndex(blank => blank.answer === card.answer && blank.question === card.question)
    if (index < 0) return false
    group.blanks.splice(index, 1)
  }
  return true
}

export function hasValidClozeMetadata(card: object): boolean {
  if (!('cloze' in card) && !('clozeSource' in card)) return true
  if (!('cloze' in card) || !('clozeSource' in card)) return false
  if (!('id' in card) || typeof card.id !== 'string' || !('answer' in card) || !('question' in card)) return false
  const cloze = getCloze(card)
  const { clozeSource } = card
  if (!cloze) return false
  if (typeof clozeSource !== 'object' || clozeSource === null
      || !('id' in clozeSource) || clozeSource.id !== card.id
      || !('clozeId' in clozeSource) || clozeSource.clozeId !== cloze.id
      || !('flashcardId' in clozeSource) || clozeSource.flashcardId !== card.id
      || !('clozeBlank' in clozeSource) || clozeSource.clozeBlank !== card.answer) return false
  try {
    const prefix = `${cloze.id}:`
    if (!card.id.startsWith(prefix)) return false
    const index = Number(card.id.slice(prefix.length))
    if (!Number.isSafeInteger(index) || index < 0 || card.id !== `${prefix}${index}`) return false
    return getBlanks(cloze.sourceText).some(blank => blank.answer === card.answer && blank.question === card.question)
  } catch {
    return false
  }
}
