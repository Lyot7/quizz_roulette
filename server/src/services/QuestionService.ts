import type { Question } from '../../../types';
import questions from '../data/questions.json';

/**
 * Service de gestion des questions
 * Responsabilité unique : chargement et distribution des questions
 */
export class QuestionService {
  private questions: Question[] = [];
  
  constructor() {
    this.loadQuestions();
  }
  
  private loadQuestions(): void {
    this.questions = questions as Question[];
  }
  
  getAllQuestions(): Question[] {
    return [...this.questions];
  }
  
  getQuestionCount(): number {
    return this.questions.length;
  }
  
  validateQuestionIndex(index: number): boolean {
    return index >= 0 && index < this.questions.length;
  }
} 