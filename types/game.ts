export type PlayerStatus = 'active' | 'inactive' | 'eliminated';

export interface Player {
  id: string;
  name: string;
  photoUrl?: string;
  points: number;
  status: PlayerStatus;
  isTarget?: boolean;
  hasShield?: boolean;
  targetRound?: number;
}

export interface PlayerStats {
  correctAnswers: number;
  totalAnswers: number;
  averageTimeToAnswer: number;
  totalPoints: number;
  targetedCount: number;
  survivedTargets: number;
}

export interface GameRoom {
  id: string;
  players: Player[];
  masterId: string;
  currentQuestionIndex: number;
  started: boolean;
  /**
   * IDs des joueurs ayant répondu à la question courante
   */
  answersGiven?: string[];
  /**
   * Statistiques détaillées par joueur (clé = player.id)
   */
  playerStats?: { [playerId: string]: PlayerStats };
}

export interface GameState {
  status: 'waiting' | 'starting' | 'in_progress' | 'ended';
  currentQuestion?: GameQuestion;
  currentRound: number;
  totalRounds: number;
  roundResults: RoundResult[];
  targetId?: string;
  rouletteResult?: number;
  winners?: string[];
  startTime?: number;
  endTime?: number;
}

/**
 * Résultat d'un joueur pour un round donné
 */
export interface PlayerRoundResult {
  id: string;
  name: string;
  photoUrl?: string;
  pointsBefore: number;
  pointsAfter: number;
  correct: boolean;
  eliminated?: boolean;
  rouletteResult?: string;
  isTarget?: boolean;
  targetRound?: number;
  shotTargetThisRound?: boolean;
  hasShield?: boolean;
  stats?: PlayerStats;
}

/**
 * Résultats d'un round pour tous les joueurs
 */
export interface RoundResults {
  questionIndex: number;
  results: PlayerRoundResult[];
}

// Types pour les questions
export interface GameQuestion {
  id: string;
  question: string;
  answers: Array<{ text: string; correct: boolean }>;
  type: 'single' | 'multiple';
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  timeLimit?: number;
}

// Types pour les réponses
export interface GameAnswer {
  questionId: string;
  playerId: string;
  selectedOption: string;
  timeToAnswer?: number;
}

// Types pour les résultats
export interface RoundResult {
  questionId: string;
  playerId: string;
  correct: boolean;
  points: number;
  timeToAnswer?: number;
}

// Types pour les événements de jeu
export type GameEvent = 
  | { type: 'GAME_STARTED'; payload: { firstQuestion: GameQuestion } }
  | { type: 'QUESTION_STARTED'; payload: { question: GameQuestion } }
  | { type: 'ANSWER_SUBMITTED'; payload: GameAnswer }
  | { type: 'ROUND_ENDED'; payload: { results: RoundResult[] } }
  | { type: 'TARGET_REVEALED'; payload: { targetId: string } }
  | { type: 'ROULETTE_RESULT'; payload: { result: number } }
  | { type: 'GAME_ENDED'; payload: { winners: string[] } };

// Types pour les options de configuration du jeu
export interface GameConfig {
  maxPlayers: number;
  minPlayers: number;
  startingPoints: number;
  maxRounds: number;
  timePerQuestion: number;
  categories?: string[];
  difficulty?: 'easy' | 'medium' | 'hard';
  rouletteOptions: number[];
} 