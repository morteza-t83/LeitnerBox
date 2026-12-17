# Leitner Box UI Design

## Navigation

Keep Decks, All Flashcards, and Settings visible in the main navigation on standard pages, including on mobile. Indicate the active destination. Open a deck's flashcard page from the deck list and start a study session from that deck's page. During study, hide the main navigation and keep the end-session action accessible.

## Deck list and flashcards

- Show decks in a vertical list with a **New deck** action above it. Each row shows the deck name, total flashcard count, and due count. Selecting the name opens the deck.
- On the deck page, show the deck name and due count above the flashcard list. Make **Start study** the primary action and place **Add flashcard** near the list heading.
- When a nonempty deck has no due cards, show the earliest upcoming review time in place of the start action. When the deck is empty, prompt the user to add the first flashcard.
- Offer timed mode next to **Start study**, off by default, with a label that explains the 15-second limit per card. The selection applies to that session and is restored if the page is reloaded. The review interval test mode stays on the Settings page.

## Study session

Put progress and the timed-mode countdown above the current flashcard. Keep the flashcard central and place the controls below it. Show **Reveal answer** first. After revealing the answer, use the same area for **I knew it** and **I didn’t know it**. Keep the mobile layout in a single column.

## All Flashcards

Place the search field and review-status filter above the results. Display them side by side when space allows and stack them on mobile. Show the question and deck name for each result. If the combined search and filter return nothing, show a message that explains there are no matching cards.

## Responsive layout and styling

Start with a light theme, a neutral background, and a single accent color for primary actions. Define the palette, spacing, and font-size scales in `src/styles/global.css` with CSS custom properties such as `--color-surface`, `--color-text`, and `--color-primary`. Reference those variables from component styles so changing the palette can be done in the shared CSS.

Use text or a numeric indicator alongside color for states such as cards due for review, incorrect answers, and the final five seconds of a timed review. Check that text, navigation, and primary controls remain usable at mobile widths without horizontal scrolling. Respect the user's reduced-motion preference.
