import type {StudyAnswer} from "./StudyAnswer";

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

