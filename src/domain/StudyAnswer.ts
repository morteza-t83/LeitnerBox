import type {BoxNumber} from "./BoxNumber";

export interface StudyAnswer {
    flashcardId: string;
    outcome: "correct" | "incorrect" | "timeout";
    nextBox: BoxNumber;
    previousBox: BoxNumber;
    previousNextReviewAtMs: number;
    nextReviewAtMs: number;
}