import { Server, Socket } from 'socket.io';
import { RoomService } from '../services/roomService';
// @ts-ignore
import type { Player } from '@/types/game';

export function registerGameHandlers(io: Server, roomService: RoomService) {
  io.on('connection', (socket: Socket) => {
    socket.on('create_room', (masterId: string, callback: (roomId: string) => void) => {
      const room = roomService.createRoom(masterId);
      callback(room.id);
    });

    socket.on('join_room', (roomId: string, player: Player, callback: (success: boolean) => void) => {
      const success = roomService.addPlayer(roomId, player);
      callback(success);
    });

    // ... autres handlers à ajouter (start_game, answer_question, roulette, etc.)
  });
} 