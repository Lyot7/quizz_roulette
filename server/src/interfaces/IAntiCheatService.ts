import type { Player, Question } from '../../../types';

/**
 * Interface pour le service anti-triche
 * Responsabilité unique : validation et prévention de la triche
 */
export interface IAntiCheatService {
  // Validation des réponses
  validateAnswerSpeed(playerId: string): { valid: boolean; error?: string };
  validateAnswerFormat(answerIndexes: any): { valid: boolean; error?: string };
  validateAnswerIndexes(answerIndexes: number[], question: Question): { valid: boolean; error?: string };
  checkDuplicateAnswer(playerId: string, answersGiven: string[]): { valid: boolean; error?: string };
  
  // Validation des choix roulette
  validateRouletteSpeed(playerId: string): { valid: boolean; error?: string };
  validateRouletteChoice(choice: string): { valid: boolean; error?: string };
  validateShootTarget(shooterId: string, targetId: string, players: Player[], currentRound: number): { valid: boolean; error?: string };
  
  // Rate limiting
  updateLastActionTime(playerId: string, action: 'answer' | 'roulette'): void;
  
  // Détection de patterns suspects
  detectSuspiciousAnswers(answerIndexes: number[], totalAnswers: number): boolean;
  logSuspiciousActivity(playerId: string, activity: string): void;
} 