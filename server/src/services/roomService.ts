// @ts-ignore
import { Player, Room } from "../../../types";
import { v4 as uuidv4 } from 'uuid';

export class RoomService {
  private rooms = new Map<string, Room>();

  createRoom(masterId: string): Room {
    const internalId = uuidv4();
    let roomId: string;
    let attempts = 0;
    do {
      roomId = this.generateRoomId();
      attempts++;
    } while (this.rooms.has(roomId) && attempts < 20);
    const room: Room = {
      id: roomId,
      status: 'waiting',
      players: [],
      masterId,
      currentQuestionIndex: 0,
      started: false,
      maxPlayers: 8,
      createdAt: Date.now(),
      answersGiven: [],
      playerStats: {},
      internalId
    };
    this.rooms.set(room.id, room);
    return room;
  }

  getRoom(roomId: string): Room | undefined {
    const room = this.rooms.get(roomId.toUpperCase());
    return room;
  }

  listOpenRooms(maxPlayers: number = 8): Room[] {
    return Array.from(this.rooms.values()).filter(room => 
      !room.started && 
      room.players.length > 0 && 
      room.players.length < maxPlayers
    );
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
    if (!room) {
      return false;
    }
    
    const player = room.players.find(p => p.id === playerId);
    const playerName = player?.name || playerId;
    
    room.players = room.players.filter((p: Player) => p.id !== playerId);
    
    if (room.players.length === 0) {
      this.rooms.delete(roomId);
      return true;
    }
    
    if (room.masterId === playerId) {
      const newMaster = room.players[0];
      if (newMaster) {
        room.masterId = newMaster.id;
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
    
    const newMaster = room.players.find(p => p.id === newMasterId);
    if (!newMaster) return false;
    
    const oldMasterId = room.masterId;
    room.masterId = newMasterId;
    
    return true;
  }

  /**
   * Force le nettoyage d'une room (pour les cas d'urgence)
   * @param roomId - ID de la room à nettoyer
   */
  forceCleanRoom(roomId: string): boolean {
    if (this.rooms.has(roomId)) {
      this.rooms.delete(roomId);
      return true;
    }
    return false;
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