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
    this.cleanEmptyRooms();
    return Array.from(this.rooms.values()).filter(room => !room.started && room.players.length > 0 && room.players.length < maxPlayers);
  }

  getAllRooms() {
    return this.rooms;
  }

  cleanEmptyRooms() {
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.players.length === 0) {
        this.rooms.delete(roomId.toUpperCase());
      }
    }
  }

  removePlayer(playerId: string) {
    for (const [roomId, room] of this.rooms.entries()) {
      const idx = room.players.findIndex(p => p.id === playerId);
      if (idx !== -1) {
        room.players.splice(idx, 1);
        // Si la room est vide après le départ, on la supprime
        if (room.players.length === 0) {
          this.rooms.delete(roomId.toUpperCase());
        }
      }
    }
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