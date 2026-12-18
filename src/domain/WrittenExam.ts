export interface WrittenExam {
    id: string;
    deckId: string;
    flashcardIds: string[];
    answers: ExamAnswer[];
}

export interface ExamAnswer{
    id: string;
    flashcardId: string;
    studentAnswer: string;
}