export type { Answer as GameAnswer } from './game';
export type { Answer as QuizAnswer } from './quiz';
export * from './game';
export type { Room as RoomDetails, RoomSummary, CreateRoomData, JoinRoomData, RoomResponse, RoomEvent } from './room';
export * from './socket';

// Types utilitaires
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type AsyncReturnType<T extends (...args: any) => Promise<any>> = T extends (...args: any) => Promise<infer R> ? R : any; 