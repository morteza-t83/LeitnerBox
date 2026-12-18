export interface Flashcard{
    id: string;
    question: string;
    answer: string;
    deckId: string;
    boxNumber: BoxNumber;
    nextReviewAtMs: number;
}

export type BoxNumber = 1 | 2 | 3 | 4 | 5;

