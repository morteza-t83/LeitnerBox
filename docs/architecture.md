# Leitner Box Architecture

## Application structure

Leitner Box is a client-side React and TypeScript application developed with Vite and pnpm. It has no backend. Product behavior and acceptance criteria are defined in [PRD.md](../PRD.md). Development workflow and dependency approval are defined in [AGENTS.md](../AGENTS.md).

| Location | Responsibility |
| --- | --- |
| `src/pages/` | Page-level components that render screens and connect user actions to application state |
| `src/components/` | UI components independent of a particular page, including feature-specific and general-purpose components |
| `src/domain/` | Data models and plain TypeScript rules such as Leitner transitions and review scheduling |
| `src/state/` | Shared React Context, reducer, and persistence coordination |
| `src/storage/` | Reading, validating, and writing persisted data |
| `src/styles/` | Shared CSS, including color variables, spacing and font-size scales, and global styles |

Organize files by responsibility first, then group them by feature within each top-level folder when enough related files make a group useful. For example, a study-only progress panel can live in `pages/study/`, while a standalone deck form can live in `components/decks/`. Use dependency on a particular page as the placement criterion. The number of places that use a component is a clue. A page can start as a single file and move into its own folder when it gains related files. Keep CSS Modules next to the files they serve and group each layer according to its own needs.

Keep the hook that provides access to shared Context in `src/state/`. Place hooks specific to a page or component alongside that page or component. Create `src/hooks/` when a general-purpose React hook is first shared across independent features. Keep pure calculations in `src/domain/` as plain TypeScript functions.

Build simple forms with React, TypeScript, and native form elements. For example, `DeckForm` receives its initial value and any error from the page, keeps the draft locally, and passes the submitted name back to the page. The page requests the shared state update, and application logic checks deck-name uniqueness.

The UI uses domain functions and dispatches state updates through the shared React state. Shared state coordinates persistence through the storage module. Storage can use domain types and validation rules. The domain stays independent of React, storage, and browser APIs. For example, a scheduling function takes the answer and review time as inputs and returns the updated review state.

## State and persistence

Use React Context and `useReducer` in `src/state/` for data used across pages and data needed to resume an unfinished study session. Shared state includes decks, cards, settings, and the unfinished study session. Apply related changes in one reducer action. Recording an answer, for example, updates the card and advances the session together.

Keep transient UI state such as form drafts, search text, the selected filter, and confirmation dialogs in local `useState` at the closest component or common parent that needs it. Compute derived values such as due counts and filtered results from the source data and current inputs. Use the current time as an input for due counts. The ordered card list captured when a study session starts belongs to the session state so it stays fixed as other cards become due.

Store persisted state as a single JSON document under one LocalStorage key. Load and validate it at startup. For each persistent change, calculate the next state with the pure reducer and save the updated document before making that state available to the UI. Each successful write includes both the updated cards and session progress.

- If no saved data exists, start with the initial state.
- If saved JSON is malformed or its structure is invalid, start with the initial state and display an error. Leave the stored value in place until the first persistent user change is saved successfully.
- If a write fails, keep the previous state and display a message asking the user to try again. A separate buffer for failed changes and automatic retries are outside the initial design.

Validate the persisted document and imported JSON against their respective formats at the point where each enters the application. Keep shared data rules, such as valid box numbers, in `src/domain/` and reuse them in both validation paths.

## Routing

Use React Router in Declarative mode with `BrowserRouter` and define the five page routes in one file. Use ordinary paths without a hash and pass deck identifiers as route parameters where needed, for example `/decks/:deckId/cards`. In local browser testing, open a nested URL directly and reload it to verify that both entry points work.

See [UI design](ui-design.md) for navigation, page layouts, and responsive behavior.

## Testing and code quality

- Run automated tests in Node.js with Vitest. Configure `pnpm test` to run the suite once.
- Cover Leitner transitions and review intervals, state changes when recording an answer, protection against duplicate recording, and validation of persisted and imported data. Supply a fixed time when testing scheduling rules.
- Manually verify browser flows, including restoring a session after reload, changing tabs during a timed session, and opening nested routes directly.
- Enable TypeScript's `strict` option and run `pnpm typecheck` for type checking.
- Run `pnpm lint` with ESLint using baseline TypeScript and React Hooks rules. Run `pnpm build` to verify the production build.

## Initial dependencies

Use React, React DOM, and React Router at runtime. Development dependencies include TypeScript, Vite and its React plugin, Vitest, ESLint, React type packages, and the packages needed for the agreed lint rules. Use React and browser APIs for state, forms, and persistence, and CSS for styling. Follow the dependency approval and documentation process in [AGENTS.md](../AGENTS.md) when a new dependency is needed.
