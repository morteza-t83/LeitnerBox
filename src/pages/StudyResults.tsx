import { Link } from 'react-router'
import type { getStudyResults } from '../domain/studyRules'

export function StudyResults({ results }: { results: ReturnType<typeof getStudyResults> }) {
  const seconds = Math.floor(results.durationMs / 1000)
  const minutes = Math.floor(seconds / 60)

  return (
    <section className="study-page">
      <h1>Study results</h1>
      <dl className="study-results">
        <div><dt>Correct</dt><dd>{results.correct}</dd></div>
        <div><dt>Incorrect</dt><dd>{results.incorrect}</dd></div>
        <div><dt>Success percentage</dt><dd>{Number(results.successPercentage.toFixed(1))}%</dd></div>
        <div><dt>Duration</dt><dd>{minutes}m {seconds % 60}s</dd></div>
        <div><dt>Cards whose box changed</dt><dd>{results.boxesChanged}</dd></div>
        {results.timeouts !== undefined && <div><dt>Timed out</dt><dd>{results.timeouts}</dd></div>}
      </dl>
      <Link className="action-link secondary" to="/decks">Back to decks</Link>
    </section>
  )
}
