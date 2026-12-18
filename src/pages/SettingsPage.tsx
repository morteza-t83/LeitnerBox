import { ImportDecks } from '../components/ImportDecks'
import { useState } from 'react'
import { useDecks } from '../state/DeckContext'
import { downloadDecks } from '../storage/exportData'

export function SettingsPage() {
  const { state, dispatch } = useDecks()
  const [error, setError] = useState<string | null>(null)

  return (
    <section>
      <h1>Settings</h1>
      <div className="settings-panel">
        <label className="settings-toggle">
          <input
            type="checkbox"
            checked={state.settings.testMode}
            onChange={event => setError(dispatch({ type: 'set-test-mode', testMode: event.target.checked }))}
            aria-describedby="test-mode-description"
          />
          Test mode
        </label>
        <p id="test-mode-description">
          Review intervals for Boxes 1–5 are 1, 2, 4, 8, and 16 {state.settings.testMode ? 'minutes' : 'days'}.
          Changes apply to future answers. Existing review times are preserved.
        </p>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <h2>Data export</h2>
      <div className="settings-panel">
        <button type="button" onClick={() => downloadDecks(state.decks, state.flashcards)}>
          Export decks and flashcards (JSON)
        </button>
        <p>Download all decks and flashcards with their current review progress.</p>
      </div>
      <h2>Data import</h2>
      <ImportDecks />
    </section>
  )
}
