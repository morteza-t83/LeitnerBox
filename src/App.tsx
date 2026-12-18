import { NavLink, Navigate, Route, Routes } from 'react-router'
import { DeckListPage } from './pages/DeckListPage'
import { DeckPage } from './pages/DeckPage'
import { DeckProvider } from './state/DeckProvider'

export function App() {
  return (
    <DeckProvider>
      <header className="site-header">
        <div className="header-content">
          <span className="brand">Leitner Box</span>
          <nav aria-label="Main navigation">
            <NavLink to="/decks">Decks</NavLink>
            <NavLink to="/flashcards">All Flashcards</NavLink>
            <NavLink to="/settings">Settings</NavLink>
          </nav>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/decks" replace />} />
          <Route path="/decks" element={<DeckListPage />} />
          <Route path="/decks/:deckId/cards" element={<DeckPage />} />
          <Route path="/flashcards" element={<section><h1>All Flashcards</h1><p className="empty">Flashcard management is coming in a later update.</p></section>} />
          <Route path="/settings" element={<section><h1>Settings</h1><p className="empty">Study settings are coming in a later update.</p></section>} />
          <Route path="*" element={<Navigate to="/decks" replace />} />
        </Routes>
      </main>
    </DeckProvider>
  )
}
