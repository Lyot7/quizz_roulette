import type { Player, PlayerStats } from '../../../types';

/**
 * Interface pour le service de gestion des joueurs
 * Responsabilité unique : gestion des joueurs et de leurs états
 */
export interface IPlayerService {
  // Création et gestion des joueurs
  createPlayer(id: string, name: string, photoUrl?: string): Player;
  updatePlayerPoints(player: Player, points: number): void;
  eliminatePlayer(player: Player): void;
  
  // Gestion des stats
  initializePlayerStats(playerId: string): PlayerStats;
  updatePlayerStats(playerId: string, stats: Partial<PlayerStats>): void;
  incrementCorrectAnswers(playerId: string): void;
  incrementTotalAnswers(playerId: string): void;
  
  // Gestion des états temporaires
  setPlayerFlag(player: Player, flag: string, value: any): void;
  getPlayerFlag(player: Player, flag: string): any;
  clearPlayerFlag(player: Player, flag: string): void;
  clearAllTemporaryFlags(players: Player[]): void;
  
  // Gestion de la cible
  setAsTarget(player: Player, round: number): void;
  removeTarget(players: Player[]): void;
  hasShield(player: Player): boolean;
  setShield(player: Player, hasShield: boolean): void;
  
  // Utilitaires
  getActivePlayers(players: Player[]): Player[];
  getEliminatedPlayers(players: Player[]): Player[];
} 