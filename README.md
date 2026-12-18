# Leitner Box

Leitner Box is a client-side flashcard project that uses React, TypeScript, and Vite. Create and rename saved decks from the Decks page. Decks are stored in the browser and restored after reloading. Select a deck name to open its flashcard page, where you can add, edit, and remove flashcards. Newly added cards are immediately due in Box 1. Deck totals and due counts update as cards change, and flashcards are restored after reloading. Use Delete deck on the deck page and confirm the prompt to remove the deck, its flashcards, and its unfinished study session.

On the Settings page, enable Test mode to use review intervals of 1, 2, 4, 8, and 16 minutes instead of days for future answers. The setting is saved in the browser, and toggling it preserves existing review times.

On a deck page, choose Add cloze flashcards and enter a sentence such as `The [[Earth]] orbits the [[Sun]].`. Each bracketed blank creates a separate, immediately due Box 1 card. During study, each question hides just its own blank, and revealing its answer shows the missing text. Choose Edit cloze sentence on any generated card to edit the shared sentence. Retained blanks keep their review schedules, and added or changed blanks start in Box 1 and are due immediately.

Choose Start study on a deck page to review its currently due cards, oldest first. Reveal each answer before grading it. Progress and review scheduling are saved together after each grade. Reload the study page or choose Resume study to continue an unfinished session. Use End session to leave the remaining cards unchanged. After the last answer or an early exit, the results screen shows correct and incorrect counts, success percentage for answered cards, elapsed time since the session started, and how many cards changed boxes.

Enable Timed mode before starting a session to give each card a 15-second deadline. The countdown continues while the browser tab is inactive, warns during the final five seconds, and records an incorrect answer automatically when time expires. Navigating away and resuming within the same page load preserves the deadline. Reloading resumes the timed session with a fresh countdown for the current card. Timed results also show the number of timeouts.

During regular study, use Undo answer to return to the last answered card and restore its previous review schedule. Redo answer reapplies the original grade. Grading a card after undoing clears redo history. Reloading or ending the session clears undo and redo availability, while saved progress is retained. The controls are disabled in timed study.

Choose Start written exam on a nonempty deck page to answer all of its flashcards in writing, including cards that are not due. Submit the exam to see the correct and incorrect totals and compare your answers with the expected answers. Grading ignores leading and trailing whitespace. Written exams leave study progress and flashcard review schedules unchanged.

Open All Flashcards to search questions and answers across decks as you type. Combine your search with the All, Due, or Not Due review-status filter. Results show each card's deck and review status.

On Settings, choose Export decks and flashcards (JSON) to download `leitner-box.json`. The file contains `decks` and `flashcards` arrays with their IDs, deck relationships, box numbers, and next review times.

To import a JSON file, choose it under Data import, review the deck and card counts, and select Import decks and flashcards. Confirm any same-name replacements. Canceling or rejecting an invalid or conflicting file leaves saved data unchanged. Replacing a deck also removes its unfinished study session.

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
