import type { Player, Question, PlayerRoundResult } from '../../../types';
import type { IGameLogicService } from '../interfaces/IGameLogicService';
import { shuffle } from '../utils/shuffle';

/**
 * Service de logique de jeu
 * Responsabilité unique : logique métier pure du jeu
 */
export class GameLogicService implements IGameLogicService {
  
  initializeQuestions(questions: Question[]): Question[] {
    return shuffle(questions).map(q => ({
      ...q,
      answers: shuffle(q.answers)
    }));
  }
  
  getCurrentQuestion(questions: Question[], index: number): Question | null {
    if (index < 0 || index >= questions.length) {
      return null;
    }
    return questions[index] || null;
  }
  
  checkAnswer(question: Question, answerIndexes: number[]): boolean {
    const correctIndexes = question.answers
      .map((answer, index) => answer.correct ? index : -1)
      .filter(index => index !== -1);
    
    return correctIndexes.length === answerIndexes.length && 
           correctIndexes.every(index => answerIndexes.includes(index));
  }
  
  calculatePoints(isCorrect: boolean, currentPoints: number): number {
    return isCorrect ? currentPoints + 1 : currentPoints;
  }
  
  isPlayerEliminated(points: number): boolean {
    return points <= 0;
  }
  
  checkGameEnd(players: Player[]): { ended: boolean; reason: string; winner?: Player } {
    const activePlayers = players.filter(p => p.status === 'active');
    
    if (activePlayers.length === 1) {
      return { ended: true, reason: 'last_player', winner: activePlayers[0] };
    }
    
    if (activePlayers.length === 0) {
      return { ended: true, reason: 'draw' };
    }
    
    return { ended: false, reason: '' };
  }
  
  applyTargetLogic(player: Player, isCorrect: boolean): void {
    if (!player.isTarget) return;
    
    if (isCorrect) {
      // La cible gagne un bouclier si elle répond correctement
      (player as any)._hasShield = true;
    } else {
      // La cible perd son bouclier si elle répond mal
      (player as any)._hasShield = false;
    }
  }
  
  canShootTarget(shooter: Player, target: Player, currentRound: number): boolean {
    // Ne peut pas se tirer dessus soi-même
    if (shooter.id === target.id) return false;
    
    // La cible doit être active
    if (target.status !== 'active') return false;
    
    // Doit être une cible valide
    if (!target.isTarget && typeof (target as any)._targetRound !== 'number') return false;
    
    // Ne peut pas tirer sur la cible le round où elle est devenue cible
    const targetRound = (target as any)._targetRound;
    if (typeof targetRound === 'number' && currentRound <= targetRound) return false;
    
    // Ne peut pas tirer plusieurs fois sur la même cible dans le même round
    const alreadyShot = (target as any)._shotThisRound?.includes(shooter.id);
    if (alreadyShot) return false;
    
    return true;
  }
  
  executeRoulette(player: Player, currentPlayers: Player[]): {
    result: 'nothing' | '-2' | '-8' | 'target';
    message: string;
    newTarget?: string;
  } {
    let outcomes: ('nothing' | '-2' | '-8' | 'target')[] = ['nothing', '-2', '-8', 'target'];
    
    // Si déjà cible, on retire 'target' des issues possibles
    if (player.isTarget) {
      outcomes = ['nothing', '-2', '-8'];
    }
    
    const result = outcomes[Math.floor(Math.random() * outcomes.length)];
    
    switch (result) {
      case 'nothing':
        return { result, message: 'Rien ne se passe.' };
      
      case '-2':
        player.points -= 2;
        return { result, message: 'Tu perds 2 points !' };
      
      case '-8':
        player.points -= 8;
        return { result, message: 'Tu perds 8 points !' };
      
      case 'target':
        // Retirer le statut de cible des autres joueurs
        currentPlayers.forEach(p => { if (p.id !== player.id) p.isTarget = false; });
        player.isTarget = true;
        return { 
          result, 
          message: 'Tu deviens la cible !',
          newTarget: player.id
        };
      
      default:
        return { result: 'nothing', message: 'Erreur dans la roulette.' };
    }
  }
  
  buildRoundResults(players: Player[], activePlayerIds: string[]): PlayerRoundResult[] {
    const playersToInclude = players.filter(p => 
      p.status === 'active' || 
      (p.status === 'eliminated' && (p as any)._eliminatedThisRound)
    );
    
    return playersToInclude.map(player => ({
      id: player.id,
      name: player.name,
      photoUrl: player.photoUrl,
      pointsBefore: typeof (player as any)._pointsBefore === 'number' ? (player as any)._pointsBefore : player.points,
      pointsAfter: player.points,
      correct: !!(player as any)._lastCorrect,
      eliminated: player.status === 'eliminated',
      rouletteResult: (player as any)._rouletteResult,
      isTarget: player.isTarget,
      targetRound: (player as any)._targetRound,
      shotTargetThisRound: !!(player as any)._shotTargetThisRound,
      hasShield: !!(player as any)._hasShield
    }));
  }
  
  shouldDoublePoints(roundIndex: number): boolean {
    return roundIndex === 10;
  }
  
  doublePlayerPoints(players: Player[]): void {
    players.forEach(player => {
      if (player.status === 'active') {
        player.points *= 2;
      }
    });
  }
} 