import type { Player, Question, PlayerRoundResult } from '../../../types';

/**
 * Interface pour le service de logique de jeu
 * Responsabilité unique : logique métier pure du jeu
 */
export interface IGameLogicService {
  // Gestion des questions
  initializeQuestions(questions: Question[]): Question[];
  getCurrentQuestion(questions: Question[], index: number): Question | null;
  
  // Gestion des réponses
  checkAnswer(question: Question, answerIndexes: number[]): boolean;
  calculatePoints(isCorrect: boolean, currentPoints: number): number;
  
  // Gestion de l'élimination
  isPlayerEliminated(points: number): boolean;
  checkGameEnd(players: Player[]): { ended: boolean; reason: string; winner?: Player };
  
  // Gestion de la cible
  applyTargetLogic(player: Player, isCorrect: boolean): void;
  canShootTarget(shooter: Player, target: Player, currentRound: number): boolean;
  
  // Gestion de la roulette
  executeRoulette(player: Player, currentPlayers: Player[]): {
    result: 'nothing' | '-2' | '-8' | 'target';
    message: string;
    newTarget?: string;
  };
  
  // Gestion des rounds
  buildRoundResults(players: Player[], activePlayerIds: string[]): PlayerRoundResult[];
  shouldDoublePoints(roundIndex: number): boolean;
  doublePlayerPoints(players: Player[]): void;
} 