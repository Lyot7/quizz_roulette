export type { Player, PlayerStatus, PlayerStats, GameState, PlayerRoundResult, RoundResults, GameQuestion, GameAnswer, RoundResult, GameEvent, GameConfig } from './game';
export type { Room, RoomSummary, CreateRoomData, JoinRoomData, RoomResponse, RoomEvent } from './room';
export type { QuestionType, Question, Answer, Quiz } from './quiz';
export type { CreatePlayerData, ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData, UseSocketReturn } from './socket';

// Types utilitaires
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type AsyncReturnType<T extends (...args: any) => Promise<any>> = T extends (...args: any) => Promise<infer R> ? R : any; 