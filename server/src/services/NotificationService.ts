import { Server } from 'socket.io';
import type { Player, PlayerRoundResult, RoomSummary } from '../../../types';

/**
 * Service de notifications
 * Responsabilité unique : communications Socket.IO vers les clients
 */
export class NotificationService {
  constructor(private io: Server) {}
  
  // Notifications des joueurs
  emitPlayersUpdate(roomId: string, room: any): void {
    this.io.to(roomId).emit('players_update', {
      players: room.players.map((p: Player) => ({
        ...p,
        targetRound: (p as any)._targetRound,
        hasShield: !!(p as any)._hasShield
      })),
      masterId: room.masterId,
      started: room.started,
      id: room.id,
    });
  }
  
  // Notifications des questions
  emitQuestion(playerId: string, data: { question: any; index: number; total: number }): void {
    this.io.to(playerId).emit('question', data);
  }
  
  emitQuestionSkipped(playerId: string, data: { index: number; total: number; message: string }): void {
    this.io.to(playerId).emit('question_skipped', data);
  }
  
  // Notifications des résultats
  emitRoundResults(roomId: string, results: PlayerRoundResult[]): void {
    this.io.to(roomId).emit('round_results', { results });
  }
  
  emitGameOver(roomId: string, data: any): void {
    this.io.to(roomId).emit('game_over', data);
  }
  
  emitPointsDoubled(roomId: string, data: any): void {
    this.io.to(roomId).emit('points_doubled', data);
  }
  
  // Notifications des salles
  emitRoomClosed(roomId: string): void {
    this.io.to(roomId).emit('room_closed');
  }
  
  emitMasterChanged(roomId: string, data: { newMasterId: string; newMasterName: string }): void {
    this.io.to(roomId).emit('master_changed', data);
  }
  
  emitAvailableRoomsUpdate(rooms: RoomSummary[]): void {
    this.io.emit('available_rooms_update', rooms);
  }
  
  // Utilitaires Socket.IO
  joinRoom(socketId: string, roomId: string): void {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.join(roomId);
    }
  }
  
  leaveRoom(socketId: string, roomId: string): void {
    const socket = this.io.sockets.sockets.get(socketId);
    if (socket) {
      socket.leave(roomId);
    }
  }
} 