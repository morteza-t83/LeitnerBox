import { useState } from 'react'
import { useDecks } from '../state/DeckContext'
import { getReplacements } from '../state/importDecks'
import { parseImport } from '../storage/importData'

export function ImportDecks() {
  const { state, dispatch } = useDecks()
  const [file, setFile] = useState<File | null>(null)
  const [data, setData] = useState<ReturnType<typeof parseImport> | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function readFile() {
    if (!file) return
    setReading(true)
    setError(null)
    setMessage(null)
    setData(null)
    try {
      setData(parseImport(await file.text()))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not read the file.')
    } finally {
      setReading(false)
    }
  }

  function applyImport() {
    if (!data) return
    const replacements = getReplacements(state.decks, data.decks)
    if (replacements.length && !window.confirm(
      'Replace these decks, including all their flashcards and unfinished study sessions?\n'
      + replacements.map(deck => deck.name).join('\n'),
    )) {
      setData(null)
      setMessage('Import canceled.')
      return
    }
    const problem = dispatch({ type: 'import', data, confirmedReplacementIds: replacements.map(deck => deck.id) })
    setError(problem)
    if (!problem) {
      setData(null)
      setMessage('Decks and flashcards imported successfully.')
    }
  }

  return (
    <div className="settings-panel">
      <label htmlFor="import-file">Choose a JSON file</label>
      <input id="import-file" type="file" accept=".json,application/json" disabled={reading}
        onChange={event => {
          setFile(event.target.files?.[0] ?? null)
          setData(null)
          setError(null)
          setMessage(null)
        }} />
      <button type="button" disabled={!file || reading} onClick={() => void readFile()}>
        {reading ? 'Reading file…' : 'Review import'}
      </button>
      {data && (
        <div>
          <p>Ready to import {data.decks.length} decks and {data.flashcards.length} flashcards.</p>
          <div className="actions">
            <button type="button" onClick={applyImport}>Import decks and flashcards</button>
            <button type="button" className="secondary" onClick={() => {
              setData(null)
              setError(null)
              setMessage('Import canceled.')
            }}>Cancel</button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </div>
  )
}
