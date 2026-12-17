# Project Dependencies

These are the initial dependencies agreed for the project. This list records the planned setup. Installed versions will be recorded in `package.json` and `pnpm-lock.yaml` when the project is initialized.

## Runtime

| Package | Purpose |
| --- | --- |
| `react` | Build components and manage application state with React hooks and Context. |
| `react-dom` | Mount the React application in the browser. |
| `react-router` | Provide client-side navigation with ordinary URLs and deck ID parameters in Declarative mode. |

## Development

| Package | Purpose |
| --- | --- |
| `typescript` | Check application types in strict mode. |
| `vite` | Run the local development server and build the production bundle. |
| `@vitejs/plugin-react` | Integrate React with Vite and enable Fast Refresh during development. |
| `@types/react` and `@types/react-dom` | Supply TypeScript declarations for React and React DOM. |
| `vitest` | Test domain rules, state transitions, and data validation in Node.js. |
| `eslint` | Run the project's lint checks. |
| `typescript-eslint` | Enable baseline TypeScript lint rules. |
| `eslint-plugin-react-hooks` | Check the rules for using React Hooks. |

pnpm is the package manager. Follow the approval process in [AGENTS.md](../AGENTS.md) before adding dependencies and record the purpose of each approved addition here.
