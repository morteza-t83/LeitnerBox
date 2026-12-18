import type { gradeExam } from '../domain/examRules'

export function ExamResults({ results }: { results: ReturnType<typeof gradeExam> }) {
  return (
    <>
      <h1>Written exam results</h1>
      <dl className="study-results">
        <div><dt>Correct</dt><dd>{results.correct}</dd></div>
        <div><dt>Incorrect</dt><dd>{results.incorrect}</dd></div>
      </dl>
      <h2>Answers</h2>
      <ol className="deck-list">
        {results.answers.map(answer => (
          <li className="flashcard-row" key={answer.flashcardId}>
            <p className={answer.correct ? undefined : 'error'}><strong>{answer.correct ? 'Correct' : 'Incorrect'}</strong></p>
            <p><strong>Question</strong> {answer.question}</p>
            <p><strong>Your answer</strong> {answer.studentAnswer.trim() ? answer.studentAnswer : '(No answer)'}</p>
            <p><strong>Expected answer</strong> {answer.expectedAnswer}</p>
          </li>
        ))}
      </ol>
    </>
  )
}
