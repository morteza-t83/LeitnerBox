# Product Requirements Document — Leitner Box

## 1. Deck and Flashcard Management

1. The user must be able to create a deck of flashcards. Deck names, flashcard questions, and flashcard answers must not be empty. Deck names must be unique.
2. The user must be able to view the flashcards within each deck. 
3. The deck list must display the total number of flashcards and the number currently due for review for each deck.
4. The user must be able to edit decks and their flashcards. Deck names, flashcard questions, and flashcard answers must not be empty. Deck names must remain unique. 
5. The user must be able to add flashcards to an existing deck or remove flashcards from it.
6. The user must be able to delete a deck. Confirmation must be requested before deletion. Deleting a deck must also delete its flashcards and unfinished study sessions.
7. Each deck has a unique ID and a name.
8. Each flashcard has a unique ID, a question, an answer, the ID of its deck, a box number from 1 to 5, and a next review time.

## 2. Data Persistence

1. Decks, flashcards, review state, any unfinished study session, and settings must be saved automatically to LocalStorage and restored after reloading or reopening the application.
2. The application must run without errors when LocalStorage is empty or contains malformed JSON or structurally invalid data.

## 3. Leitner Box and Review Scheduling

1. Flashcards must belong to one of five boxes. Each new flashcard starts in Box 1 and is immediately due for review. A correct answer moves the flashcard to the next box, while an incorrect answer returns it to Box 1. A flashcard in Box 5 remains in Box 5 after a correct answer.
2. A flashcard is due for review when its next review time is at or before the current time.
3. The review intervals for Boxes 1 through 5 must be 1, 2, 4, 8, and 16 days, respectively. The next review time must be calculated based on the new box. 
4. The user must be able to enable or disable a test mode on the Settings page. In test mode, the review intervals for Boxes 1 through 5 are 1, 2, 4, 8, and 16 minutes, respectively.
5. Changing test mode must preserve all existing next review times. When an answer is recorded, the next review time must be calculated using the setting active at that moment.

## 4. Study Sessions

1. The user must be able to start a study session using the due flashcards of a selected deck. 
2. Flashcards must be presented in order, starting with the oldest due flashcard.
3. During a study session, the user must first see the question and then the answer. The user can select “I knew it” or “I didn’t know it” only after the answer is revealed. The flashcard must be updated according to Requirement 3-1. After recording the answer, the updated flashcard state must be saved, and the next flashcard must be displayed. 
4. If no flashcards are due, a study session must not start. If the deck contains flashcards, the earliest upcoming review time must be displayed. If the deck is empty, the application must prompt the user to add a flashcard.
5. The user must be able to end a study session early. Unanswered flashcards must remain unchanged. 
6. Only one unfinished study session may exist at any given time. 
7. After a page reload, an unfinished study session must resume at the same card and retain all previously recorded answers and the running counts of correct and incorrect answers.
8. During a study session, the application must display the total number of cards in the session and the running counts of correct and incorrect answers.
9. When a study session ends, the application must display the counts of correct and incorrect answers, the success percentage, the session duration, and the number of cards whose box changed. For timed sessions, it must also display the number of cards that timed out.
10. When a study session starts, it must capture the ordered list of cards due at that time. Cards that become due during the session must wait for a later session.

## 5. Timed Study Sessions

1. In timed mode, the user must have only 15 seconds to answer each flashcard. The timer must start when the question is displayed and continue until the answer is recorded. 
2. A visual warning must be displayed during the final five seconds. 
3. When the 15-second interval expires, an incorrect answer must be recorded, the flashcard must be updated according to Requirement 3-1, and the next flashcard must be displayed. 
4. Switching browser tabs must not pause or extend the current card’s 15-second deadline.
5. Only one answer may be recorded for the current card, even if the user clicks twice quickly or submits an answer as the timer expires.
6. After reloading the page, the timer for the current flashcard must restart from the beginning.

## 6. Search and Filtering

1. The application must provide an All Flashcards page where the user can search flashcards by question and answer. 
2. Search results must update as the user types. 
3. Search must be case-insensitive. 
4. The user must be able to filter flashcards by review status: due, not due, or all. 
5. Search and filtering must work together.

## 7. Import and Export

1. The user must be able to export decks and flashcards as a JSON file. 
2. The user must be able to import decks and flashcards from a JSON file. 
3. Invalid import files like invalid json or valid json with wrong data must be rejected without modifying existing data.
4. By default, importing a valid JSON file adds its decks and flashcards to the existing data. If an imported deck has the same name as an existing deck, the application must ask the user to confirm replacing that deck and all its flashcards. Canceling the import must leave all existing data unchanged.
5. After applying any confirmed deck replacements, if the import would result in duplicate deck IDs or duplicate flashcard IDs, the application must reject the entire import, explain the conflict, and leave existing data unchanged.

## 8. User Interface and User Experience

1. The application must have a responsive design. 
2. Appropriate feedback must be displayed for empty, error, and loading states. 
3. Visual effects must only be used for a specific purpose. 
4. Visual effects must not slow down the application or make answer visibility dependent on animation completion.
5. The application must provide navigable pages for the deck list, flashcards within a deck, study sessions, all flashcards, and settings.
6. The current flashcard must be the primary visual element on the study session page.
7. The application must disable motion effects when the user has enabled reduced motion (prefers-reduced-motion: reduce)

## 9. Cloze Flashcards

1. The user must be able to create cloze flashcards by entering a sentence containing one or more missing words. 
2. Each expression enclosed in `[[ ]]` represents a blank. Each blank must generate a separate flashcard. A sentence containing two blanks must generate two flashcards. 
3. Each generated flashcard must hide its corresponding blank on the question side and reveal the hidden text when the user reveals the answer. 
4. Invalid cloze text, including unclosed blanks or text without any blanks, must not be accepted. 
5. When cloze source text is edited, the application must create cards for added blanks, delete cards for removed blanks, and preserve the box and next review time of cards for all remaining blanks. Editing only the text outside a blank must preserve its card’s box and next review time. Changing the text inside a blank must replace its card with a new card that starts in Box 1 and is immediately due for review.
6. Each flashcard must have its own box and review time.

The following bonus features are deferred until all required features have been implemented and verified.


## 10. Undo and Redo (Bonus)

1. During regular study sessions, the user must be able to undo the most recent answer and apply it again.
2. Undo must restore the flashcard’s box and next review time and the session statistics to their values before the answer was recorded.
3. The user must be able to redo an undone action. 
4. Recording a new answer for an undone flashcard must invalidate the previous redo action.
5. Undo and Redo must be disabled in timed study sessions.
6. Undo and Redo history must be cleared when the page is reloaded or the study session ends.

## 11. Written Exams (Bonus)

1. The user must be able to start a written exam for a selected deck. 
2. During a written exam, only the questions must initially be displayed, and the user must type their answers.
3. After receiving the user's answers, the application must display the correct answers and the results. 
4. Leading and trailing whitespace must be ignored when evaluating answers. 
5. The number of correct and incorrect answers must be displayed. For each incorrect answer, the question, the user's answer, and the correct answer must be shown. 
6. Written exams must be independent of study sessions and must not modify flashcard boxes or review times.

## 12. Out of Scope

- User accounts and authentication
- Cloud storage and cross-device synchronization