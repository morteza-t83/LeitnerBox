# Product Requirements Document — Leitner Box

## 1. Deck and Flashcard Management

1. The user must be able to create a deck of flashcards. Deck names, flashcard questions, and flashcard answers must not be empty. Deck names must be unique.
2. The user must be able to view the flashcards within a deck.
3. The user must be able to edit decks and their flashcards. Deck names, flashcard questions, and flashcard answers must not be empty. Deck names must remain unique.
4. The user must be able to delete a deck. Confirmation must be requested before deletion. Deleting a deck must also delete its flashcards and unfinished study sessions.

## 2. Data Persistence

5. Data must be stored in LocalStorage and preserved after closing and reopening the application.
6. The application must run without errors when stored data is empty or invalid.

## 3. Leitner Box and Review Scheduling

7. Flashcards must belong to one of five boxes. Initially, each flashcard belongs to Box 1. A correct answer moves the flashcard to the next box, while an incorrect answer returns it to Box 1. A flashcard in Box 5 remains in Box 5 after a correct answer.
8. The review intervals for Boxes 1 through 5 must be 1, 2, 4, 8, and 16 days, respectively. The next review time must be calculated based on the new box.
9. The review interval unit must be easily switchable between days and minutes while preserving the numerical intervals.

## 4. Study Sessions

10. The user must be able to start a study session using the due flashcards of a selected deck.
11. Flashcards must be presented in order, starting with the oldest due flashcard.
12. During a study session, the user must first see the question and then the answer. The user must be able to indicate whether they knew the answer. The flashcard must be updated according to Requirement 7. After recording the answer, the updated flashcard state must be saved, and the next flashcard must be displayed.
13. If no flashcards are due, a study session must not start, and the nearest upcoming review time must be displayed.
14. The user must be able to end a study session early. Unanswered flashcards must remain unchanged.
15. Only one unfinished study session may exist at any given time.
16. When an unfinished study session is restored, it must resume from the oldest unanswered flashcard.

## 5. Timed Study Sessions

17. In timed mode, the user must have only 15 seconds to answer each flashcard. The timer must start when the question is displayed and continue until the answer is recorded.
18. A visual warning must be displayed during the final five seconds.
19. When the 15-second interval expires, an incorrect answer must be recorded, the flashcard must be updated according to Requirement 7, and the next flashcard must be displayed.
20. The timer must not depend on the active browser tab. Duplicate answer submissions must be prevented.
21. After reloading the page, the timer for the current flashcard must restart from the beginning.

## 6. Search and Filtering

22. The application must provide an All Flashcards page where the user can search flashcards by question and answer.
23. Search must be case-insensitive.
24. The user must be able to filter flashcards by review status: due, not due, or all.
25. Search and filtering must work together.

## 7. Import and Export

26. The user must be able to export decks and flashcards as a JSON file.
27. The user must be able to import decks and flashcards from a JSON file.
28. Invalid import files must be rejected without modifying existing data.

## 8. User Interface and User Experience

29. The application must have a responsive design.
30. Appropriate feedback must be displayed for empty, error, and loading states.
31. Visual effects must only be used for a specific purpose.
32. Visual effects must not slow down the application or make answer visibility dependent on animation completion.

## 9. Cloze Flashcards

33. The user must be able to create cloze flashcards by entering a sentence containing one or more missing words.
34. Each expression enclosed in `[[ ]]` represents a blank. Each blank must generate a separate flashcard. A sentence containing two blanks must generate two flashcards.
35. Each generated flashcard must hide its corresponding blank and reveal it after answering.
36. Invalid cloze text, including unclosed blanks or text without any blanks, must not be accepted.
37. When a cloze flashcard is edited, the new cloze flashcard must be added, and its previous cloze flashcard must be deleted.
38. Each flashcard must have its own box and review time.

## 10. Undo and Redo

39. During regular study sessions, the user must be able to undo the most recent answer and apply it again.
40. The user must be able to redo an undone action.
41. Recording a new answer for an undone flashcard must invalidate the previous redo action.

## 11. Written Exams

42. The user must be able to start a written exam.
43. During a written exam, only the questions must initially be displayed, and the user must type their answers.
44. After receiving the user's answers, the application must display the correct answers and the results.
45. Leading and trailing whitespace must be ignored when evaluating answers.
46. The number of correct and incorrect answers must be displayed. For each incorrect answer, the question, the user's answer, and the correct answer must be shown.
47. Written exams must be independent of study sessions and must not modify flashcard boxes or review times.