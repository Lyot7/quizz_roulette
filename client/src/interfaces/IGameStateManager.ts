import type { Player, Question, PlayerRoundResult } from '@/types';

/**
 * Interface pour la gestion d'état du jeu - Single Responsibility Principle
 */
export interface IGameStateManager {
  // State getters
  readonly room: { players: Player[]; masterId: string; started: boolean; id: string } | null;
  readonly currentQuestion: { question: Question; index: number; total: number } | null;
  readonly gamePhase: 'question' | 'results' | 'waiting';
  readonly roundResults: PlayerRoundResult[];
  readonly isAnswered: boolean;
  readonly timer: number;
  
  // State setters
  updateRoom(room: any): void;
  setQuestion(question: { question: Question; index: number; total: number }): void;
  setAnswered(answered: boolean): void;
  setGamePhase(phase: 'question' | 'results' | 'waiting'): void;
  setRoundResults(results: PlayerRoundResult[]): void;
  startTimer(): void;
  stopTimer(): void;
  
  // Game logic
  resetForNewQuestion(): void;
  resetForNewRound(): void;
} 