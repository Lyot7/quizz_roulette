import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';

const app = express();
const server = http.createServer(app);

const isDevelopment = process.env.NODE_ENV === 'development';
const allowedOrigins = isDevelopment 
  ? ['http://localhost:3000'] 
  : ['https://roulette-next.xyz-agency.com'];

// Middleware pour logger les requêtes
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Route de santé
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// --- SERVE NEXT.JS BUILD EN PRODUCTION ---
if (!isDevelopment) {
  const clientBuildPath = path.resolve(__dirname, '../../client/.next');
  const clientPublicPath = path.resolve(__dirname, '../../client/public');

  // Sert les assets statiques Next.js
  app.use('/_next', express.static(clientBuildPath));
  app.use('/public', express.static(clientPublicPath));
  app.use('/icons', express.static(path.join(clientPublicPath, 'icons')));

  // Sert le manifest et le service worker
  app.get('/manifest.json', (req, res) => {
    res.sendFile(path.join(clientPublicPath, 'manifest.json'));
  });
  app.get('/sw.js', (req, res) => {
    res.sendFile(path.join(clientPublicPath, 'sw.js'));
  });

  // Catch-all : renvoie index.html pour le routing Next.js
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'server/pages/index.html'));
  });
}
// --- FIN SERVE NEXT.JS BUILD ---

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization']
  },
  path: '/socket.io/',
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
  connectTimeout: 45000,
  maxHttpBufferSize: 1e8,
  allowEIO3: true,
  cookie: {
    name: 'io',
    path: '/',
    httpOnly: true,
    sameSite: 'lax'
  },
  allowUpgrades: true,
  perMessageDeflate: {
    threshold: 2048
  }
});

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id} from ${socket.handshake.headers.origin}`);

  socket.on('disconnect', (reason) => {
    console.log(`Client disconnected: ${socket.id}, reason: ${reason}`);
  });

  socket.on('error', (error) => {
    console.error(`Socket error for ${socket.id}:`, error);
  });

  socket.on('ping', () => {
    socket.emit('pong');
  });
});

const roomService = new RoomService();
registerGameHandlers(io, roomService);

const PORT = process.env.PORT || 4000;
server.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Socket.IO server running on port ${PORT}`);
  console.log(`Environment: ${isDevelopment ? 'Development' : 'Production'}`);
  console.log(`Allowed origins: ${allowedOrigins.join(', ')}`);
  console.log(`WebSocket path: /socket.io/`);
  console.log(`Transports: websocket, polling`);
  console.log(`Server listening on all interfaces (0.0.0.0)`);
}); 