import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import next from 'next';
import path from 'path';
import cors from 'cors';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';

// Configuration
const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '4000', 10);

// Logging utility
const log = (level: string, message: string, ...args: any[]) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`, ...args);
};

async function startServer() {
  try {
    log('info', `Starting Roulette Russe Quiz in ${dev ? 'DEVELOPMENT' : 'PRODUCTION'} mode...`);

    // Determine client directory path
    const clientDir = dev 
      ? path.join(__dirname, '../../client')
      : path.join(process.cwd(), 'client');

    log('info', `Client directory: ${clientDir}`);

    // Initialize Next.js
    const nextApp = next({
      dev,
      dir: clientDir,
      hostname,
      port, // Use same port for production
    });

    const handle = nextApp.getRequestHandler();
    await nextApp.prepare();
    log('info', 'Next.js application prepared successfully');

    // Create Express server
    const app = express();
    const server = http.createServer(app);

    // Configure CORS for production
    const corsOptions = {
      origin: dev ? true : [
        'https://roulette-next.xyz-agency.com',
        'https://www.roulette-next.xyz-agency.com'
      ],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };
    app.use(cors(corsOptions));

    // Security headers
    app.use((req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('X-XSS-Protection', '1; mode=block');
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      next();
    });

    // Request logging (only for non-static assets)
    app.use((req, res, next) => {
      if (!req.path.startsWith('/_next') && 
          !req.path.startsWith('/socket.io') && 
          !req.path.includes('.')) {
        log('info', `${req.method} ${req.url} - ${req.ip}`);
      }
      next();
    });

    // Configure Socket.IO
    const io = new Server(server, {
      cors: corsOptions,
      path: '/socket.io/',
      transports: ['polling', 'websocket'],
      pingTimeout: 60000,
      pingInterval: 25000,
      connectTimeout: 45000,
    });

    // Health check endpoint for Coolify
    app.get('/health', (req, res) => {
      res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        version: '1.0.0',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        socketConnections: io.engine.clientsCount || 0,
        port: port,
        clientDir: clientDir,
      });
    });

    // Simple ping endpoint
    app.get('/ping', (req, res) => {
      res.status(200).send('pong');
    });

    // Initialize game services
    const roomService = new RoomService();
    registerGameHandlers(io, roomService);

    // Socket.IO connection handling
    io.on('connection', (socket) => {
      log('info', `Client connected: ${socket.id}`);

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

    // Handle all other routes with Next.js
    app.all('*', (req, res) => {
      return handle(req, res);
    });

    // Start the server
    server.listen(port, hostname, () => {
      log('info', '🚀 Server started successfully!');
      log('info', `📍 URL: http://${hostname}:${port}`);
      log('info', `🔌 Socket.IO: ws://${hostname}:${port}/socket.io/`);
      log('info', `🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
      log('info', `📁 Client directory: ${clientDir}`);
      log('info', `✅ Ready for Coolify deployment`);
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      log('info', `${signal} received, shutting down gracefully...`);
      server.close(() => {
        log('info', 'Server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    log('error', 'Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server
startServer(); 