import { NavLink, Navigate, Route, Routes, useMatch } from 'react-router'
import { DeckListPage } from './pages/DeckListPage'
import { DeckPage } from './pages/DeckPage'
import { SettingsPage } from './pages/SettingsPage'
import { StudyPage } from './pages/StudyPage'
import { DeckProvider } from './state/DeckProvider'
import { useDecks } from './state/DeckContext'

function SiteHeader() {
  const studying = useMatch('/study')
  const { state } = useDecks()
  return (
    <header className="site-header">
      <div className="header-content">
        <span className="brand">Leitner Box</span>
        {!studying && <nav aria-label="Main navigation">
          <NavLink to="/decks">Decks</NavLink>
          <NavLink to="/flashcards">All Flashcards</NavLink>
          <NavLink to="/settings">Settings</NavLink>
          {state.studySession && <NavLink to="/study">Resume study</NavLink>}
        </nav>}
      </div>
    </header>
  )
}

export function App() {
  return (
    <DeckProvider>
      <SiteHeader />
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/decks" replace />} />
          <Route path="/decks" element={<DeckListPage />} />
          <Route path="/decks/:deckId/cards" element={<DeckPage />} />
          <Route path="/study" element={<StudyPage />} />
          <Route path="/flashcards" element={<section><h1>All Flashcards</h1><p className="empty">Flashcard management is coming in a later update.</p></section>} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/decks" replace />} />
        </Routes>
      </main>
    </DeckProvider>
  )
}
