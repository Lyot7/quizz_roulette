export type PlayerStatus = 'waiting' | 'ready' | 'playing' | 'eliminated';

export interface Player {
  id: string;
  name: string;
  photoUrl?: string;
  score: number;
  status: PlayerStatus;
  isTarget?: boolean;
  lastAnswer?: {
    correct: boolean;
    timestamp: number;
  };
}

export interface Room {
  id: string;
  status: 'waiting' | 'playing' | 'finished';
  players: Record<string, Player>;
  currentRound?: number;
  maxPlayers: number;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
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