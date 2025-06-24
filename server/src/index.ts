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

const startServer = async () => {
  const expressApp = express();
  const server = http.createServer(expressApp);

  // Middleware CORS simplifié
  const corsOptions = {
    origin: dev ? ['http://localhost:3000', 'http://localhost:4000'] : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  };
  expressApp.use(cors(corsOptions));

  // Middleware pour les headers de sécurité
  expressApp.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // Middleware pour logger les requêtes
  expressApp.use((req, res, next) => {
    log('info', `${req.method} ${req.url} - ${req.ip}`);
    next();
  });

  // Configuration Socket.IO simplifiée
  const io = new Server(server, {
    cors: {
      origin: dev ? ['http://localhost:3000', 'http://localhost:4000'] : true,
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

  // Route de santé améliorée pour Coolify
  expressApp.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: dev ? 'development' : 'production',
      version: '1.0.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      socketConnections: io.engine.clientsCount || 0
    });
  });

  // Route de test simple pour vérifier que le serveur fonctionne
  expressApp.get('/ping', (req, res) => {
    res.status(200).send('pong');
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

  // Configuration différente selon l'environnement
  if (!dev) {
    // En production, servir l'application Next.js compilée
    log('info', 'Configuring production mode with Next.js standalone...');
    
    // Servir les fichiers statiques de Next.js
    expressApp.use('/_next', express.static(path.join(__dirname, '../../.next')));
    expressApp.use('/static', express.static(path.join(__dirname, '../../.next/static')));
    expressApp.use(express.static(path.join(__dirname, '../../public')));
    
    // Utiliser le serveur Next.js standalone
    try {
      const { createServer } = require(path.join(__dirname, '../../server.js'));
      const nextRequestHandler = createServer({
        hostname,
        port: port + 1, // Port différent pour éviter les conflits
        dir: path.join(__dirname, '../..'),
        dev: false,
        conf: {}
      });
      
      // Route pour toutes les pages Next.js (sauf API routes et Socket.IO)
      expressApp.get('*', (req, res, next) => {
        // Skip Socket.IO, API health/ping routes
        if (req.path.startsWith('/socket.io') || req.path.startsWith('/health') || req.path.startsWith('/ping')) {
          return next();
        }
        // Déléguer à Next.js
        return nextRequestHandler(req, res);
      });
      
      log('info', 'Next.js standalone server configured');
    } catch (error) {
      log('error', 'Failed to configure Next.js standalone server:', error);
      // Fallback: servir une page simple
      expressApp.get('*', (req, res) => {
        if (req.path.startsWith('/socket.io') || req.path.startsWith('/health') || req.path.startsWith('/ping')) {
          return;
        }
        res.json({ 
          message: 'Roulette Russe Quiz API',
          environment: 'production',
          socketUrl: `ws://${hostname}:${port}/socket.io/`,
          healthCheck: `http://${hostname}:${port}/health`,
          error: 'Next.js frontend not available'
        });
      });
    }
  } else {
    // En dev, route par défaut pour indiquer que le serveur fonctionne
    expressApp.get('/', (req, res) => {
      res.json({ 
        message: 'Server is running',
        environment: 'development',
        socketUrl: `ws://${hostname}:${port}/socket.io/`,
        healthCheck: `http://${hostname}:${port}/health`
      });
    });
  }

  server.listen(port, hostname, () => {
    log('info', `🚀 Server started successfully!`);
    log('info', `📍 URL: http://${hostname}:${port}`);
    log('info', `🔌 Socket.IO: ws://${hostname}:${port}/socket.io/`);
    log('info', `🌍 Environment: ${dev ? 'Development' : 'Production'}`);
    if (dev) {
      log('info', `📱 Client Next.js: http://localhost:3000`);
    }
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
};

startServer().catch((error) => {
  log('error', 'Failed to start server:', error);
  process.exit(1);
}); 