# Leitner Box

Leitner Box is a client-side flashcard project that uses React, TypeScript, and Vite. Create and rename saved decks from the Decks page. Decks are stored in the browser and restored after reloading. Select a deck name to open its flashcard page.

## Local setup

Use Node.js 24 LTS and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Check TypeScript in strict mode. |
| `pnpm lint` | Run ESLint with the TypeScript and React Hooks rules. |
| `pnpm test` | Run Vitest once in Node.js. |
| `pnpm build` | Check TypeScript and build the production bundle into `dist/`. |
| `pnpm preview` | Serve the production bundle locally after a build. |

See the [requirements](PRD.md), [architecture](docs/architecture.md), and [approved dependencies](docs/dependencies.md).

