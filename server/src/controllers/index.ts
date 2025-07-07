// Export des contrôleurs
export { GameController } from './GameController';

// Fonction helper pour l'initialisation (compatibilité avec l'ancien code)
import { Server } from 'socket.io';
import { RoomService } from '../services/roomService';
import { GameController } from './GameController';

export function registerGameHandlers(io: Server, roomService: RoomService): void {
  const gameController = new GameController(io, roomService);
  gameController.registerHandlers();
} 