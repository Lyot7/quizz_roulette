export type QuestionType = 'single' | 'multiple';

export interface Answer {
  text: string;
  correct: boolean;
}

export interface Question {
  question: string;
  answers: Answer[];
  type: QuestionType;
}

export interface Quiz {
  questions: Question[];
} 