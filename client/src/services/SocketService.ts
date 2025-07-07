import type { Socket } from 'socket.io-client';
import type { ISocketService } from '@/interfaces/ISocketService';
import type { ServerToClientEvents, ClientToServerEvents, CreatePlayerData } from '@/types';

/**
 * Service Socket concret - implémente ISocketService
 * Responsabilité unique : gestion de la communication WebSocket
 */
export class SocketService implements ISocketService {
  constructor(private _socket: Socket<ServerToClientEvents, ClientToServerEvents> | null) {}

  get socket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
    return this._socket;
  }

  get isConnected(): boolean {
    return this._socket?.connected ?? false;
  }

  get isConnecting(): boolean {
    return this._socket?.connected === false && this._socket?.disconnected === false;
  }

  get error(): string | null {
    // Cette propriété devrait être gérée par le contexte socket
    return null;
  }

  async createRoom(player: CreatePlayerData): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!this._socket?.emit) {
        reject(new Error('Socket not connected'));
        return;
      }

      this._socket.emit('create_room', player, (roomId: string) => {
        resolve(roomId);
      });
    });
  }

  async joinRoom(roomId: string, player: CreatePlayerData): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this._socket?.emit) {
        reject(new Error('Socket not connected'));
        return;
      }

      this._socket.emit('join_room', roomId, player, (success: boolean) => {
        resolve(success);
      });
    });
  }

  async leaveRoom(roomId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this._socket?.emit) {
        reject(new Error('Socket not connected'));
        return;
      }

      this._socket.emit('leave_room', roomId, () => {
        resolve();
      });
    });
  }

  async answerQuestion(roomId: string, answers: string[]): Promise<{ correct: boolean; points: number; error?: string }> {
    return new Promise((resolve, reject) => {
      if (!this._socket?.emit) {
        reject(new Error('Socket not connected'));
        return;
      }

      this._socket.emit('answer_question', roomId, answers, (result) => {
        resolve(result);
      });
    });
  }

  async makeRouletteChoice(roomId: string, choice: 'lose1' | 'roulette' | 'shoot', targetId?: string): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this._socket?.emit) {
        reject(new Error('Socket not connected'));
        return;
      }

      this._socket.emit('roulette_choice', roomId, choice, (res: any) => {
        resolve(res);
      }, targetId);
    });
  }

  onPlayersUpdate(callback: (data: any) => void): () => void {
    if (!this._socket) return () => {};
    
    this._socket.on('players_update', callback);
    return () => this._socket?.off('players_update', callback);
  }

  onQuestion(callback: (data: any) => void): () => void {
    if (!this._socket) return () => {};
    
    this._socket.on('question', callback);
    return () => this._socket?.off('question', callback);
  }

  onGameOver(callback: (data: any) => void): () => void {
    if (!this._socket) return () => {};
    
    this._socket.on('game_over', callback);
    return () => this._socket?.off('game_over', callback);
  }

  onRoomClosed(callback: () => void): () => void {
    if (!this._socket) return () => {};
    
    this._socket.on('room_closed', callback);
    return () => this._socket?.off('room_closed', callback);
  }
} 