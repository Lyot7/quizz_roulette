import type { Room, RoomSummary, RoomEvent } from './room';
import type { Player } from './game';
import type { Question, Answer } from './quiz';

// Type for player data when creating a room (client only provides basic info)
export interface CreatePlayerData {
  name: string;
  photoUrl?: string;
}

// Événements envoyés du client vers le serveur
export interface ClientToServerEvents {
  // Gestion des rooms
  'create_room': (player: CreatePlayerData, callback: (roomId: string) => void) => void;
  'join_room': (roomId: string, player: CreatePlayerData, callback: (success: boolean) => void) => void;
  'leave_room': (roomId: string, callback?: () => void) => void;
  'start_game': (roomId: string) => void;
  'get_players': (roomId: string) => void;
  'get_available_rooms': (callback: (rooms: RoomSummary[]) => void) => void;

  // Gestion du jeu
  'answer_question': (roomId: string, selected: string[], callback: (result: { correct: boolean; points: number; error?: string }) => void) => void;
  'roulette_choice': (roomId: string, choice: 'lose1' | 'roulette' | 'shoot', callback: (res: any) => void, targetId?: string) => void;
}

// Événements envoyés du serveur vers le client
export interface ServerToClientEvents {
  // Gestion des rooms
  'players_update': (room: { players: Player[]; masterId: string; started: boolean; id: string }) => void;
  'room_closed': () => void;
  'available_rooms_update': (rooms: RoomSummary[]) => void;
  'master_changed': (data: { newMasterId: string; newMasterName: string }) => void;

  // Gestion du jeu
  'question': (data: { question: Question; index: number; total: number }) => void;
  'question_skipped': (data: { index: number; total: number; message: string }) => void;
  'game_over': (data: { reason: string; winner?: Player }) => void;
  'round_results': (data: { results: any[] }) => void;
  'points_doubled': (data: { message: string; players: { id: string; name: string; points: number; status: string }[] }) => void;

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
  socket: import('socket.io-client').Socket<ServerToClientEvents, ClientToServerEvents> | null;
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