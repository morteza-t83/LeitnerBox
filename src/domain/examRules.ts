import type { Flashcard } from './Flashcard'
import type { WrittenExam } from './WrittenExam'

export function getExamCards(cards: readonly Flashcard[], deckId: string) {
  return cards.filter(card => card.deckId === deckId)
}

export function gradeExam(cards: readonly Flashcard[], exam: WrittenExam) {
  const cardsById = new Map(getExamCards(cards, exam.deckId).map(card => [card.id, card]))
  const answersById = new Map(exam.answers.map(answer => [answer.flashcardId, answer.studentAnswer]))
  const answers = exam.flashcardIds.map(flashcardId => {
    const card = cardsById.get(flashcardId)
    if (!card) throw new Error('Exam flashcard not found.')
    const studentAnswer = answersById.get(flashcardId) ?? ''
    return {
      flashcardId,
      question: card.question,
      studentAnswer,
      expectedAnswer: card.answer,
      correct: studentAnswer.trim() === card.answer.trim(),
    }
  })
  const correct = answers.filter(answer => answer.correct).length
  return { correct, incorrect: answers.length - correct, answers }
}
