// @ts-ignore
import { Player, Room } from "@types/game";

export class RoomService {
  private rooms: Map<string, Room> = new Map();

  createRoom(masterId: string): Room {
    const room: Room = {
      id: this.generateRoomId(),
      players: [],
      masterId,
      currentQuestionIndex: 0,
      started: false,
      answersGiven: [],
    };
    this.rooms.set(room.id, room);
    return room;
  }

  addPlayer(roomId: string, player: Player): boolean {
    const room = this.rooms.get(roomId.toUpperCase());
    if (!room) return false;
    room.players.push(player);
    return true;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId.toUpperCase());
  }

  listOpenRooms(maxPlayers: number = 8): Room[] {
    return Array.from(this.rooms.values()).filter(room => !room.started && room.players.length < maxPlayers);
  }

  getAllRooms() {
    return this.rooms;
  }

  // ... autres méthodes à ajouter (removePlayer, startGame, updatePoints, roulette, etc.)

  private generateRoomId(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    for (let i = 0; i < 6; i++) {
      id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return id;
  }
} 