import type { Player } from './game';

export interface Room {
  id: string;
  internalId?: string;
  status: 'waiting' | 'playing' | 'finished';
  players: Player[];
  masterId: string;
  currentQuestionIndex: number;
  started: boolean;
  maxPlayers: number;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  /**
   * IDs des joueurs ayant répondu à la question courante
   */
  answersGiven?: string[];
  /**
   * Statistiques détaillées par joueur (clé = player.id)
   */
  playerStats?: { [playerId: string]: any };
  settings?: {
    initialPoints: number;
    pointsForCorrectAnswer: number;
    pointsLostForIncorrectAnswer: number;
    targetPointsLoss: number;
    maxRounds?: number;
  };
}

export interface RoomSummary {
  id: string;
  players: number;
  maxPlayers: number;
  status: Room['status'];
}

export interface CreateRoomData {
  maxPlayers: number;
  settings?: Room['settings'];
}

export interface JoinRoomData {
  name: string;
  photoUrl?: string;
}

export interface RoomResponse {
  success: boolean;
  roomId?: string;
  error?: string;
}

export interface RoomEvent {
  type: 'player_joined' | 'player_left' | 'game_started' | 'game_ended' | 'round_started' | 'round_ended';
  payload: any;
  timestamp: number;
} 