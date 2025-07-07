import type { Player, Question } from '../../../types';
import type { IAntiCheatService } from '../interfaces/IAntiCheatService';

/**
 * Service anti-triche
 * Responsabilité unique : validation et prévention de la triche
 */
export class AntiCheatService implements IAntiCheatService {
  private lastAnswerTimes = new Map<string, number>();
  private lastRouletteTimes = new Map<string, number>();
  
  validateAnswerSpeed(playerId: string): { valid: boolean; error?: string } {
    const now = Date.now();
    const lastTime = this.lastAnswerTimes.get(playerId) || 0;
    const timeSinceLastAnswer = now - lastTime;
    
    if (timeSinceLastAnswer < 1000) {
      return { valid: false, error: 'Réponse trop rapide. Attendez un peu.' };
    }
    
    return { valid: true };
  }
  
  validateAnswerFormat(answerIndexes: any): { valid: boolean; error?: string } {
    if (!Array.isArray(answerIndexes)) {
      return { valid: false, error: 'Format de réponse invalide.' };
    }
    
    return { valid: true };
  }
  
  validateAnswerIndexes(answerIndexes: number[], question: Question): { valid: boolean; error?: string } {
    const answerIndexesAsNumbers = answerIndexes.map(idx => parseInt(idx.toString(), 10));
    const maxValidIndex = question.answers.length - 1;
    
    const hasInvalidIndex = answerIndexesAsNumbers.some(idx => 
      isNaN(idx) || idx < 0 || idx > maxValidIndex
    );
    
    if (hasInvalidIndex) {
      return { valid: false, error: 'Indices de réponse invalides.' };
    }
    
    return { valid: true };
  }
  
  checkDuplicateAnswer(playerId: string, answersGiven: string[]): { valid: boolean; error?: string } {
    if (answersGiven.includes(playerId)) {
      return { valid: false, error: 'Déjà répondu à cette question.' };
    }
    
    return { valid: true };
  }
  
  validateRouletteSpeed(playerId: string): { valid: boolean; error?: string } {
    const now = Date.now();
    const lastTime = this.lastRouletteTimes.get(playerId) || 0;
    const timeSinceLastRoulette = now - lastTime;
    
    if (timeSinceLastRoulette < 500) {
      return { valid: false, error: 'Choix trop rapide. Attendez un peu.' };
    }
    
    return { valid: true };
  }
  
  validateRouletteChoice(choice: string): { valid: boolean; error?: string } {
    if (!['lose1', 'roulette', 'shoot'].includes(choice)) {
      return { valid: false, error: 'Choix invalide.' };
    }
    
    return { valid: true };
  }
  
  validateShootTarget(shooterId: string, targetId: string, players: Player[], currentRound: number): { valid: boolean; error?: string } {
    if (!targetId || typeof targetId !== 'string') {
      return { valid: false, error: 'ID de cible invalide.' };
    }
    
    const target = players.find(p => p.id === targetId && p.id !== shooterId);
    if (!target) {
      return { valid: false, error: 'Cible non trouvée.' };
    }
    
    const hasTargetRound = typeof (target as any)._targetRound === 'number';
    if (!target.isTarget && !hasTargetRound) {
      return { valid: false, error: 'Cette cible ne peut pas être visée.' };
    }
    
    if (target.status === 'eliminated') {
      return { valid: false, error: 'Cette cible a été éliminée.' };
    }
    
    const targetRound = (target as any)._targetRound;
    if (typeof targetRound === 'number' && currentRound <= targetRound) {
      return { valid: false, error: 'La cible ne peut pas être visée au round où elle est devenue cible.' };
    }
    
    if ((target as any)._shotThisRound?.includes(shooterId)) {
      return { valid: false, error: 'Tu as déjà tiré sur la cible ce round.' };
    }
    
    return { valid: true };
  }
  
  updateLastActionTime(playerId: string, action: 'answer' | 'roulette'): void {
    const now = Date.now();
    
    if (action === 'answer') {
      this.lastAnswerTimes.set(playerId, now);
    } else if (action === 'roulette') {
      this.lastRouletteTimes.set(playerId, now);
    }
  }
  
  detectSuspiciousAnswers(answerIndexes: number[], totalAnswers: number): boolean {
    // Détection de réponses suspectes (toutes les réponses cochées)
    return answerIndexes.length === totalAnswers;
  }
  
  logSuspiciousActivity(playerId: string, activity: string): void {
    // Log pour surveillance (pourrait être étendu avec un système de logging plus sophistiqué)
    console.warn(`[ANTI-CHEAT] Suspicious activity from ${playerId}: ${activity}`);
  }
} 