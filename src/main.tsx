import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Missing React root element')
}

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <main>
        <h1>Leitner Box</h1>
      </main>
    </BrowserRouter>
  </StrictMode>,
)
