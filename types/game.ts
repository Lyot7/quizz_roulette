export type PlayerStatus = 'active' | 'inactive' | 'eliminated';

export interface Player {
  id: string;
  name: string;
  photoUrl?: string;
  points: number;
  status: PlayerStatus;
  isTarget?: boolean;
}

export interface Room {
  id: string;
  players: Player[];
  masterId: string;
  currentQuestionIndex: number;
  started: boolean;
  /**
   * IDs des joueurs ayant répondu à la question courante
   */
  answersGiven?: string[];
}

export interface GameState {
  room: Room;
  currentPlayerId: string;
  quizFinished: boolean;
} 