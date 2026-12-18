export interface Cloze {
    id: string;
    sourceText: string;
}

export interface ClozeSource {
    id: string;
    clozeBlank: string;
    flashcardId: string;
    clozeId: string;
}