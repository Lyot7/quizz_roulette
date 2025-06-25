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
      return true;
    }
    
    // Si le joueur qui part était le MJ, on transmet le rôle au premier joueur disponible
    if (room.masterId === playerId) {
      const newMaster = room.players[0];
      if (newMaster) {
        room.masterId = newMaster.id;
        console.log(`[RoomService] MJ transmis de ${playerId} à ${newMaster.id} dans la room ${roomId}`);
      }
    }
    
    return true;
  }

  /**
   * Transmet le rôle de maître de jeu à un autre joueur
   * @param roomId - ID de la room
   * @param newMasterId - ID du nouveau maître de jeu
   * @returns true si la transmission a réussi, false sinon
   */
  transferMasterRole(roomId: string, newMasterId: string): boolean {
    const room = this.getRoom(roomId);
    if (!room) return false;
    
    // Vérifie que le nouveau MJ existe dans la room
    const newMaster = room.players.find(p => p.id === newMasterId);
    if (!newMaster) return false;
    
    const oldMasterId = room.masterId;
    room.masterId = newMasterId;
    console.log(`[RoomService] MJ transmis de ${oldMasterId} à ${newMasterId} dans la room ${roomId}`);
    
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