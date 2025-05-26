import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', credentials: true },
});

const roomService = new RoomService();
registerGameHandlers(io, roomService);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Socket.IO server running on http://localhost:${PORT}`);
}); 