import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';
import cors from 'cors';
import next from 'next';

// Configuration des variables d'environnement
const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || 'localhost';
const port = Number(process.env.PORT) || 4000;
const logLevel = process.env.LOG_LEVEL || 'info';
const corsOrigin = process.env.CORS_ORIGIN || (dev ? 'http://localhost:3000' : 'https://roulette-next.xyz-agency.com');
const enableMetrics = process.env.ENABLE_METRICS === 'true';

// Validation des variables d'environnement en production
if (!dev) {
  const requiredVars = ['CORS_ORIGIN'];
  const missing = requiredVars.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error(`❌ Variables d'environnement manquantes en production: ${missing.join(', ')}`);
    process.exit(1);
  }
}

// Configuration du logging
const log = (level: string, message: string, ...args: any[]) => {
  const levels = { error: 0, warn: 1, info: 2, debug: 3 };
  const currentLevel = levels[logLevel as keyof typeof levels] || 2;
  const messageLevel = levels[level as keyof typeof levels] || 2;
  
  if (messageLevel <= currentLevel) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`, ...args);
  }
};

// Initialiser Next.js avec le chemin vers le client
const app = next({ 
  dev, 
  hostname, 
  port,
  dir: path.join(__dirname, '../../client'), // Chemin vers le client Next.js
  conf: {
    distDir: '.next' // Spécifier le dossier de build
  }
});
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const expressApp = express();
  const server = http.createServer(expressApp);

  // Middleware CORS configuré via variable d'environnement
  expressApp.use(cors({
    origin: corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

  // Middleware pour les headers de sécurité
  expressApp.use((req, res, next) => {
    // Headers de sécurité de base
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    
    // CSP header adaptatif selon l'environnement
    const csp = dev 
      ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' http://localhost:* ws://localhost:*; manifest-src 'self'; worker-src 'self' blob:;"
      : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' wss://roulette-next.xyz-agency.com; manifest-src 'self'; worker-src 'self' blob:;";
    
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
      version: process.env.npm_package_version || 'unknown'
    });
  });

  // Configuration Socket.IO
  const io = new Server(server, {
    cors: {
      origin: corsOrigin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true,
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

  // Toutes les autres requêtes sont gérées par Next.js
  expressApp.all('*', (req, res) => {
    return handle(req, res);
  });

  server.listen(port, hostname, () => {
    log('info', `🚀 Server started successfully!`);
    log('info', `📍 URL: http://${hostname}:${port}`);
    log('info', `🔌 Socket.IO: ws://${hostname}:${port}/socket.io/`);
    log('info', `🌍 Environment: ${dev ? 'Development' : 'Production'}`);
    log('info', `📊 Metrics: ${enableMetrics ? 'Enabled' : 'Disabled'}`);
    log('info', `🔒 CORS Origin: ${corsOrigin}`);
    log('info', `📝 Log Level: ${logLevel}`);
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