import type {BoxNumber} from "./BoxNumber";

export interface Flashcard{
    id: string;
    question: string;
    answer: string;
    deckId: string;
    boxNumber: BoxNumber;
    nextReviewAtMs: number;
}

