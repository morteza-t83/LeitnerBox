import { NavLink, Navigate, Route, Routes, useMatch } from 'react-router'
import { AllFlashcardsPage } from './pages/AllFlashcardsPage'
import { DeckListPage } from './pages/DeckListPage'
import { DeckPage } from './pages/DeckPage'
import { SettingsPage } from './pages/SettingsPage'
import { StudyPage } from './pages/StudyPage'
import { ExamPage } from './pages/ExamPage'
import { DeckProvider } from './state/DeckProvider'
import { useDecks } from './state/DeckContext'

function SiteHeader() {
  const { state } = useDecks()
  const studying = useMatch('/study') && state.studySession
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
          <Route path="/decks/:deckId/exam" element={<ExamPage />} />
          <Route path="/study" element={<StudyPage />} />
          <Route path="/flashcards" element={<AllFlashcardsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/decks" replace />} />
        </Routes>
      </main>
    </DeckProvider>
  )
}
