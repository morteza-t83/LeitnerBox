import type {BoxNumber} from "./Flashcard";

export type StudySession = RegularStudySession | TimedStudySession;

interface BaseStudySession {
    id: string;
    deckId: string;
    flashcardIds: string[];
    answerHistory: StudyAnswer[];
    undoNumber: number;
    elapsedMs: number;
    lastStartedAtMs: number;
}
interface TimedStudySession extends BaseStudySession {
    mode: "timed"
}

interface RegularStudySession extends BaseStudySession {
    mode: "regular"
}

interface StudyAnswer {
    flashcardId: string;
    outcome: "correct" | "incorrect" | "timeout";
    nextBox: BoxNumber;
    previousBox: BoxNumber;
    previousNextReviewAtMs: number;
    nextReviewAtMs: number;
}

