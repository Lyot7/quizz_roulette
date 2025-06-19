import type { Room, RoomSummary, Player, RoomEvent } from './room';
import type { Question, Answer } from './game';

// Événements envoyés du client vers le serveur
export interface ClientToServerEvents {
  // Gestion des rooms
  'room:create': (roomName: string, callback: (error?: string) => void) => void;
  'room:join': (roomId: string, player: Player, callback: (error?: string) => void) => void;
  'room:leave': (callback: (error?: string) => void) => void;
  'room:start': (callback: (error?: string) => void) => void;
  'room:fetch': (callback: (rooms: RoomSummary[], error?: string) => void) => void;

  // Gestion du jeu
  'game:answer': (answer: Answer, callback: (error?: string) => void) => void;
  'game:target': (playerId: string, callback: (error?: string) => void) => void;
  'game:ready': (callback: (error?: string) => void) => void;
  'game:roulette': (callback: (error?: string) => void) => void;
}

// Événements envoyés du serveur vers le client
export interface ServerToClientEvents {
  // Gestion des rooms
  'room:updated': (room: Room) => void;
  'room:deleted': (roomId: string) => void;
  'room:created': (room: Room) => void;
  'room:joined': (room: Room) => void;
  'room:left': () => void;

  // Gestion du jeu
  'game:started': (question: Question) => void;
  'game:question': (question: Question) => void;
  'game:answer': (playerId: string, correct: boolean) => void;
  'game:target': (targetId: string) => void;
  'game:roulette': (result: number) => void;
  'game:over': (winners: Player[]) => void;

  // Gestion des erreurs et état
  'error': (error: Error) => void;
  'connect': () => void;
  'disconnect': (reason: string) => void;
  'connect_error': (error: Error) => void;
}

// Events internes au serveur
export interface InterServerEvents {
  ping: () => void;
}

// Data stockée dans la socket
export interface SocketData {
  userId: string;
  currentRoom?: string;
}

// Types pour le hook useSocket
export interface UseSocketReturn {
  socket: any; // TODO: Typer correctement avec Socket.io
  connected: boolean;
  error: Error | null;
  reconnecting: boolean;
  isReady: boolean;
  emit: <T extends keyof ClientToServerEvents>(
    event: T,
    ...args: Parameters<ClientToServerEvents[T]>
  ) => Promise<void>;
  on: <T extends keyof ServerToClientEvents>(
    event: T,
    callback: ServerToClientEvents[T]
  ) => () => void;
} 