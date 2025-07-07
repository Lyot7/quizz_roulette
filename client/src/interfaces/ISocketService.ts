import type { Socket } from 'socket.io-client';
import type { ServerToClientEvents, ClientToServerEvents, CreatePlayerData } from '@/types';

/**
 * Interface pour le service Socket - Dependency Inversion Principle
 */
export interface ISocketService {
  readonly socket: Socket<ServerToClientEvents, ClientToServerEvents> | null;
  readonly isConnected: boolean;
  readonly isConnecting: boolean;
  readonly error: string | null;
  
  // Room operations
  createRoom(player: CreatePlayerData): Promise<string>;
  joinRoom(roomId: string, player: CreatePlayerData): Promise<boolean>;
  leaveRoom(roomId: string): Promise<void>;
  
  // Game operations
  answerQuestion(roomId: string, answers: string[]): Promise<{ correct: boolean; points: number; error?: string }>;
  makeRouletteChoice(roomId: string, choice: 'lose1' | 'roulette' | 'shoot', targetId?: string): Promise<any>;
  
  // Event subscriptions
  onPlayersUpdate(callback: (data: any) => void): () => void;
  onQuestion(callback: (data: any) => void): () => void;
  onGameOver(callback: (data: any) => void): () => void;
  onRoomClosed(callback: () => void): () => void;
} 