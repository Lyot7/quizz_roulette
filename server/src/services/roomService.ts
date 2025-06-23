// @ts-ignore
import { Player, Room } from "../../../types";

export class RoomService {
  private rooms = new Map<string, Room>();

  createRoom(masterId: string): Room {
    const room: Room = {
      id: this.generateRoomId(),
      status: 'waiting',
      players: [],
      masterId,
      currentQuestionIndex: 0,
      started: false,
      maxPlayers: 8,
      createdAt: Date.now(),
      answersGiven: [],
      playerStats: {}
    };
    this.rooms.set(room.id, room);
    return room;
  }

  getRoom(roomId: string): Room | undefined {
    const room = this.rooms.get(roomId.toUpperCase());
    return room;
  }

  listOpenRooms(maxPlayers: number = 8): Room[] {
    return Array.from(this.rooms.values()).filter(room => !room.started && room.players.length > 0 && room.players.length < maxPlayers);
  }

  addPlayerToRoom(roomId: string, player: Player): boolean {
    const room = this.getRoom(roomId);
    if (!room || room.started || room.players.length >= room.maxPlayers) {
      return false;
    }
    room.players.push(player);
    return true;
  }

  removePlayerFromRoom(roomId: string, playerId: string): boolean {
    const room = this.getRoom(roomId);
    if (!room) return false;
    
    room.players = room.players.filter((p: Player) => p.id !== playerId);
    
    // Si la room est vide après le départ, on la supprime
    if (room.players.length === 0) {
      this.rooms.delete(roomId);
    }
    
    return true;
  }

  private generateRoomId(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
} 