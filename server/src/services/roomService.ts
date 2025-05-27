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

  // ... autres méthodes à ajouter (removePlayer, startGame, updatePoints, roulette, etc.)

  private generateRoomId(): string {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  }
} 