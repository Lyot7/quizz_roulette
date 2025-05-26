import { NextRequest } from 'next/server';
import { EVENTS } from '@/constants/game';
import { Player, Room, Question } from '@/types/game';
import { quizQuestions } from '@/constants/quizData';
import { generateRoomId, getShuffledQuestions, getRouletteOutcome } from '@/lib/utils/game';
import { INITIAL_POINTS } from '@/constants/game';

// Type definitions for Socket.IO with custom properties
interface GameSocket {
  roomId?: string;
  playerId?: string;
  join: (room: string) => void;
  leave: (room: string) => void;
  emit: (event: string, data: any) => void;
  on: (event: string, callback: (data: any) => void) => void;
}

// Store rooms in memory
interface ServerRoom {
  id: string;
  name: string;
  players: Map<string, { player: Player; socket: GameSocket }>;
  questions: Question[];
  currentQuestionIndex: number | null;
  isActive: boolean;
  gameMasterId: string;
}

// In-memory storage for rooms
const rooms: Map<string, ServerRoom> = new Map();

// API route handler
export async function GET(req: NextRequest) {
  return new Response('Socket.IO server is running. Connect with a Socket.IO client.', {
    status: 200,
    headers: {
      'content-type': 'text/plain',
    }
  });
}

// Helper functions for Socket.IO communication
function broadcastToRoom(room: ServerRoom, event: string, data: any) {
  for (const [, { socket }] of room.players.entries()) {
    socket.emit(event, data);
  }
}

function sendToClient(socket: GameSocket, event: string, data: any) {
  socket.emit(event, data);
}

// Export the helper functions for use in the Socket.IO server
export {
  broadcastToRoom,
  sendToClient,
  rooms
}; 