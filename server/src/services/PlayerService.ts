import type { Player, PlayerStats } from '../../../types';
import type { IPlayerService } from '../interfaces/IPlayerService';

/**
 * Service de gestion des joueurs
 * Responsabilité unique : gestion des joueurs et de leurs états
 */
export class PlayerService implements IPlayerService {
  
  createPlayer(id: string, name: string, photoUrl?: string): Player {
    return {
      id,
      name: name || 'Joueur',
      photoUrl,
      points: 7,
      status: 'active',
      isTarget: false
    };
  }
  
  updatePlayerPoints(player: Player, points: number): void {
    player.points = points;
  }
  
  eliminatePlayer(player: Player): void {
    player.status = 'eliminated';
    (player as any)._eliminatedThisRound = true;
  }
  
  initializePlayerStats(playerId: string): PlayerStats {
    return {
      correctAnswers: 0,
      totalAnswers: 0,
      averageTimeToAnswer: 0,
      totalPoints: 7,
      targetedCount: 0,
      survivedTargets: 0
    };
  }
  
  updatePlayerStats(playerId: string, stats: Partial<PlayerStats>): void {
    // Cette méthode sera utilisée par les contrôleurs pour mettre à jour les stats
    // L'implémentation dépend de comment les stats sont stockées (room.playerStats)
  }
  
  incrementCorrectAnswers(playerId: string): void {
    // Sera implémenté par le contrôleur avec access aux room.playerStats
  }
  
  incrementTotalAnswers(playerId: string): void {
    // Sera implémenté par le contrôleur avec access aux room.playerStats
  }
  
  setPlayerFlag(player: Player, flag: string, value: any): void {
    (player as any)[flag] = value;
  }
  
  getPlayerFlag(player: Player, flag: string): any {
    return (player as any)[flag];
  }
  
  clearPlayerFlag(player: Player, flag: string): void {
    delete (player as any)[flag];
  }
  
  clearAllTemporaryFlags(players: Player[]): void {
    players.forEach(player => {
      delete (player as any)._pointsBefore;
      delete (player as any)._rouletteResult;
      delete (player as any)._lastCorrect;
      delete (player as any)._shotTargetThisRound;
      delete (player as any)._shotThisRound;
      delete (player as any)._eliminatedThisRound;
    });
  }
  
  setAsTarget(player: Player, round: number): void {
    player.isTarget = true;
    (player as any)._targetRound = round;
  }
  
  removeTarget(players: Player[]): void {
    players.forEach(player => {
      player.isTarget = false;
    });
  }
  
  hasShield(player: Player): boolean {
    return !!(player as any)._hasShield;
  }
  
  setShield(player: Player, hasShield: boolean): void {
    (player as any)._hasShield = hasShield;
  }
  
  getActivePlayers(players: Player[]): Player[] {
    return players.filter(player => player.status === 'active');
  }
  
  getEliminatedPlayers(players: Player[]): Player[] {
    return players.filter(player => player.status === 'eliminated');
  }
} 