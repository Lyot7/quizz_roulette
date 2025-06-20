import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';
import cors from 'cors';
import next from 'next';

// Configuration simplifiée sans variables d'environnement
const dev = process.env.NODE_ENV !== 'production';
const hostname = dev ? 'localhost' : '0.0.0.0';
const port = dev ? 4000 : (process.env.PORT ? Number(process.env.PORT) : 4000);

// Configuration du logging
const log = (level: string, message: string, ...args: any[]) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`, ...args);
};

// Initialiser Next.js avec le chemin vers le client
const app = next({ 
  dev, 
  hostname: 'localhost', // Toujours localhost pour Next.js
  port: dev ? 3000 : 4000, // Port différent en dev
  dir: path.join(__dirname, '../../client'),
  conf: {
    distDir: '.next'
  }
});
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const expressApp = express();
  const server = http.createServer(expressApp);

  // Middleware CORS simplifié
  expressApp.use(cors({
    origin: dev ? ['http://localhost:3000'] : true, // En prod, accepter toutes les origines
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

  // Middleware pour les headers de sécurité
  expressApp.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // CSP header simplifié
    const csp = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws: wss:; manifest-src 'self'; worker-src 'self' blob:;";
    res.setHeader('Content-Security-Policy', csp);
    
    next();
  });

  // Middleware pour logger les requêtes
  expressApp.use((req, res, next) => {
    log('info', `${req.method} ${req.url} - ${req.ip}`);
    next();
  });

  // Route de santé
  expressApp.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: dev ? 'development' : 'production',
      version: '1.0.0'
    });
  });

  // Configuration Socket.IO simplifiée
  const io = new Server(server, {
    cors: {
      origin: dev ? ['http://localhost:3000'] : true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    },
    path: '/socket.io/',
    transports: ['polling', 'websocket'],
    pingTimeout: 60000,
    pingInterval: 25000,
    connectTimeout: 45000,
    maxHttpBufferSize: 1e8,
    allowEIO3: true,
    cookie: {
      name: 'io',
      path: '/',
      httpOnly: true,
      sameSite: dev ? 'lax' : 'strict'
    },
    allowUpgrades: true,
    perMessageDeflate: {
      threshold: 2048
    }
  });

  // Fix MaxListenersExceededWarning
  server.setMaxListeners(20);
  io.setMaxListeners(20);

  io.on('connection', (socket) => {
    log('info', `Client connected: ${socket.id} from ${socket.handshake.headers.origin}`);

    socket.on('disconnect', (reason) => {
      log('info', `Client disconnected: ${socket.id}, reason: ${reason}`);
    });

    socket.on('error', (error) => {
      log('error', `Socket error for ${socket.id}:`, error);
    });

    socket.on('ping', () => {
      socket.emit('pong');
    });
  });

  const roomService = new RoomService();
  registerGameHandlers(io, roomService);

  // En développement, servir Next.js sur un port séparé
  if (dev) {
    // Toutes les autres requêtes sont gérées par Next.js
    expressApp.all('*', (req, res) => {
      return handle(req, res);
    });
  } else {
    // En production, servir les fichiers statiques de Next.js
    const clientPath = path.join(__dirname, '../../client');
    const nextPath = path.join(clientPath, '.next');
    const publicPath = path.join(clientPath, 'public');
    
    // Servir les fichiers statiques de Next.js
    expressApp.use(express.static(nextPath));
    expressApp.use(express.static(publicPath));
    
    // Route catch-all pour le SPA - servir index.html
    expressApp.get('*', (req, res) => {
      const indexPath = path.join(nextPath, 'server/app/index.html');
      const fallbackPath = path.join(publicPath, 'index.html');
      
      // Essayer d'abord le fichier Next.js, puis le fallback
      if (require('fs').existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else if (require('fs').existsSync(fallbackPath)) {
        res.sendFile(fallbackPath);
      } else {
        res.status(404).send('Page not found');
      }
    });
  }

  server.listen(port, hostname, () => {
    log('info', `🚀 Server started successfully!`);
    log('info', `📍 URL: http://${hostname}:${port}`);
    log('info', `🔌 Socket.IO: ws://${hostname}:${port}/socket.io/`);
    log('info', `🌍 Environment: ${dev ? 'Development' : 'Production'}`);
  });

  // Gestion gracieuse de l'arrêt
  process.on('SIGTERM', () => {
    log('info', 'SIGTERM received, shutting down gracefully...');
    server.close(() => {
      log('info', 'Server closed');
      process.exit(0);
    });
  });

  process.on('SIGINT', () => {
    log('info', 'SIGINT received, shutting down gracefully...');
    server.close(() => {
      log('info', 'Server closed');
      process.exit(0);
    });
  });
}).catch((error) => {
  log('error', 'Failed to start server:', error);
  process.exit(1);
}); 