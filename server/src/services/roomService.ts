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
    console.log(`[RoomService] Room créée: ${room.id} par ${masterId} (internalId=${internalId})`);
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
      console.log(`[RoomService] Impossible d'ajouter ${player.name} à la room ${roomId}: room=${!!room}, started=${room?.started}, players=${room?.players.length}, max=${room?.maxPlayers}`);
      return false;
    }
    room.players.push(player);
    console.log(`[RoomService] ${player.name} ajouté à la room ${roomId}`);
    return true;
  }

  removePlayerFromRoom(roomId: string, playerId: string): boolean {
    const room = this.getRoom(roomId);
    if (!room) {
      console.log(`[RoomService] Room ${roomId} non trouvée pour supprimer ${playerId}`);
      return false;
    }
    
    const player = room.players.find(p => p.id === playerId);
    const playerName = player?.name || playerId;
    
    room.players = room.players.filter((p: Player) => p.id !== playerId);
    console.log(`[RoomService] ${playerName} supprimé de la room ${roomId}, reste ${room.players.length} joueurs`);
    
    if (room.players.length === 0) {
      console.log(`[RoomService] Room ${roomId} vide, suppression immédiate`);
      this.rooms.delete(roomId);
      console.log(`[RoomService] Room ${roomId} supprimée définitivement`);
      return true;
    }
    
    if (room.masterId === playerId) {
      const newMaster = room.players[0];
      if (newMaster) {
        room.masterId = newMaster.id;
        console.log(`[RoomService] MJ transmis de ${playerName} à ${newMaster.name} dans la room ${roomId}`);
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
    console.log(`[RoomService] MJ transmis de ${oldMasterId} à ${newMaster.name} dans la room ${roomId}`);
    
    return true;
  }

  /**
   * Force le nettoyage d'une room (pour les cas d'urgence)
   * @param roomId - ID de la room à nettoyer
   */
  forceCleanRoom(roomId: string): boolean {
    if (this.rooms.has(roomId)) {
      this.rooms.delete(roomId);
      console.log(`[RoomService] Room ${roomId} forcée au nettoyage`);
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