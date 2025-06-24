import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import fs from 'fs';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';
import cors from 'cors';

// Configuration production pour monorepo
const hostname = '0.0.0.0';
const port = 4000;
const socketUrl = 'https://roulette-next.xyz-agency.com';

// Configuration du logging
const log = (level: string, message: string, ...args: any[]) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`, ...args);
};

const startServer = async () => {
  log('info', 'Starting Roulette Russe Quiz in PRODUCTION mode...');
  
  const expressApp = express();
  const server = http.createServer(expressApp);

  // Middleware CORS
  const corsOptions = {
    origin: true, // Autoriser toutes les origines en production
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

  // Middleware de logging
  expressApp.use((req, res, next) => {
    log('info', `${req.method} ${req.url} - ${req.ip}`);
    next();
  });

  // Configuration Socket.IO
  const io = new Server(server, {
    cors: {
      origin: true,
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
      sameSite: 'strict'
    },
    allowUpgrades: true,
    perMessageDeflate: {
      threshold: 2048
    }
  });

  // Route de santé pour Coolify
  expressApp.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: 'production',
      version: '1.0.0',
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      socketConnections: io.engine.clientsCount || 0,
      port: port,
      socketUrl: socketUrl
    });
  });

  // Route de test simple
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

  // Configuration pour servir Next.js en production
  log('info', 'Production mode: Setting up Next.js static serving...');
  
  // Chemins corrigés pour le monorepo (depuis server/dist/server/src/ vers client/)
  const projectRoot = path.join(__dirname, '../../../../'); // Remonte à la racine du projet
  const clientPath = path.join(projectRoot, 'client');
  const nextStaticPath = path.join(clientPath, '.next');
  const nextServerPath = path.join(clientPath, '.next/server');
  const publicPath = path.join(clientPath, 'public');
  
  log('info', `Project root: ${projectRoot}`);
  log('info', `Client path: ${clientPath}`);
  log('info', `Next static path: ${nextStaticPath}`);
  log('info', `Next server path: ${nextServerPath}`);
  log('info', `Public path: ${publicPath}`);
  
  // Vérifier l'existence des dossiers
  const nextExists = fs.existsSync(nextStaticPath);
  const nextServerExists = fs.existsSync(nextServerPath);
  const publicExists = fs.existsSync(publicPath);
  
  log('info', `Next.js build exists: ${nextExists}`);
  log('info', `Next server exists: ${nextServerExists}`);
  log('info', `Public exists: ${publicExists}`);
  
  // Servir les fichiers statiques Next.js
  if (nextExists) {
    expressApp.use('/_next', express.static(nextStaticPath));
    expressApp.use('/static', express.static(path.join(nextStaticPath, 'static')));
    log('info', 'Next.js static files configured');
  }
  
  if (publicExists) {
    expressApp.use(express.static(publicPath));
    log('info', 'Public files configured');
  }
  
  // Servir les pages statiques Next.js directement
  let pagesConfigured = false;
  
  if (nextServerExists) {
    try {
      const appPagesPath = path.join(nextServerPath, 'app');
      
      if (fs.existsSync(appPagesPath)) {
        log('info', 'Found Next.js app directory, configuring static pages...');
        
        // Servir index.html pour la page d'accueil
        const indexPath = path.join(appPagesPath, 'index.html');
        if (fs.existsSync(indexPath)) {
          expressApp.get('/', (req, res) => {
            log('info', 'Serving Next.js homepage');
            res.sendFile(indexPath);
          });
          pagesConfigured = true;
          log('info', 'Homepage configured');
        }
        
        // Servir les autres pages statiques
        const pages = ['create', 'join', 'offline'];
        pages.forEach(page => {
          const pagePath = path.join(appPagesPath, `${page}.html`);
          if (fs.existsSync(pagePath)) {
            expressApp.get(`/${page}`, (req, res) => {
              log('info', `Serving Next.js page: /${page}`);
              res.sendFile(pagePath);
            });
            pagesConfigured = true;
            log('info', `Page /${page} configured`);
          }
        });
        
        // Route pour les salles dynamiques - vérifier structure
        const roomDirPath = path.join(appPagesPath, 'room');
        if (fs.existsSync(roomDirPath)) {
          // Chercher le template de room
          const roomFiles = fs.readdirSync(roomDirPath);
          log('info', `Room directory contents: ${roomFiles.join(', ')}`);
          
          // Pour les pages dynamiques, Next.js ne génère pas de HTML statique
          // On utilise une page template ou on crée une redirection
          expressApp.get('/room/:roomId', (req, res) => {
            log('info', `Serving room page: /room/${req.params.roomId}`);
            
            // Template HTML simple pour les rooms
            const roomHtml = `
              <!DOCTYPE html>
              <html>
              <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>Room ${req.params.roomId} - Roulette Russe Quiz</title>
                <link rel="preconnect" href="https://fonts.googleapis.com">
                <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
                <style>
                  * { margin: 0; padding: 0; box-sizing: border-box; }
                  body { 
                    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; 
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                  }
                  .container { 
                    text-align: center; 
                    max-width: 600px; 
                    padding: 2rem;
                    background: rgba(255, 255, 255, 0.1);
                    backdrop-filter: blur(10px);
                    border-radius: 20px;
                    border: 1px solid rgba(255, 255, 255, 0.2);
                  }
                  .loading { margin: 2rem 0; }
                  .spinner {
                    border: 4px solid rgba(255, 255, 255, 0.3);
                    border-radius: 50%;
                    border-top: 4px solid #fff;
                    width: 60px;
                    height: 60px;
                    animation: spin 1s linear infinite;
                    margin: 0 auto;
                  }
                  @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                  }
                  .error { color: #ff6b6b; margin-top: 1rem; }
                  a { color: #4fc3f7; text-decoration: none; }
                  a:hover { text-decoration: underline; }
                </style>
              </head>
              <body>
                <div class="container">
                  <h1>🎲 Room ${req.params.roomId}</h1>
                  <div class="loading">
                    <div class="spinner"></div>
                    <p>Chargement de la partie...</p>
                  </div>
                  <div id="error" class="error" style="display: none;">
                    <p>Erreur de chargement. <a href="/">Retour à l'accueil</a></p>
                  </div>
                </div>
                
                <script>
                  // Simulation de chargement puis redirection vers l'app Next.js
                  // En production, ceci serait géré par Next.js
                  setTimeout(() => {
                    document.getElementById('error').style.display = 'block';
                  }, 5000);
                </script>
              </body>
              </html>
            `;
            
            res.send(roomHtml);
          });
          pagesConfigured = true;
          log('info', `Room pages configured with dynamic template`);
        }
      }
    } catch (error) {
      log('error', 'Error configuring Next.js static pages:', error instanceof Error ? error.message : String(error));
    }
  }
  
  // Fallback pour les pages non trouvées
  expressApp.get('*', (req, res) => {
    if (req.path.startsWith('/socket.io') || 
        req.path.startsWith('/health') || 
        req.path.startsWith('/ping')) {
      return;
    }
    
    // Si on a configuré les pages statiques mais qu'on arrive ici, c'est une 404
    if (pagesConfigured) {
      res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Page non trouvée - Roulette Russe Quiz</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .container { max-width: 600px; margin: 0 auto; }
            a { color: #2563eb; text-decoration: none; margin: 10px; }
            a:hover { text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🎲 Page non trouvée</h1>
            <p>La page ${req.path} n'existe pas.</p>
            <p><a href="/">← Retour à l'accueil</a></p>
          </div>
        </body>
        </html>
      `);
    } else {
      // Fallback complet si les pages statiques ne sont pas disponibles
      res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Roulette Russe Quiz</title>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .container { max-width: 600px; margin: 0 auto; }
            .status { background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .error { background: #fef2f2; color: #dc2626; }
            .success { background: #f0fdf4; color: #16a34a; }
            .warning { background: #fffbeb; color: #d97706; }
            a { color: #2563eb; text-decoration: none; margin: 10px; }
            a:hover { text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🎲 Roulette Russe Quiz</h1>
            <div class="status success">
              <h2>✅ Serveur API actif</h2>
              <p>Le serveur fonctionne correctement</p>
            </div>
            <div class="status warning">
              <h2>⚠️ Interface utilisateur en mode dégradé</h2>
              <p>Les pages statiques Next.js ne sont pas disponibles</p>
              <p>Vérifiez que le build client a bien été effectué</p>
            </div>
            <h3>Endpoints disponibles:</h3>
            <p>
              <a href="/health">🔍 Health Check</a>
              <a href="/ping">📡 Ping Test</a>
            </p>
            <h3>Informations techniques:</h3>
            <p>Environment: production</p>
            <p>Socket.IO: ws://${hostname}:${port}/socket.io/</p>
            <p>Socket URL: ${socketUrl}</p>
            <p>Next.js build: ${nextExists ? 'Found' : 'Missing'}</p>
            <p>Next server: ${nextServerExists ? 'Found' : 'Missing'}</p>
          </div>
        </body>
        </html>
      `);
    }
  });

  server.listen(port, hostname, () => {
    log('info', `🚀 Server started successfully!`);
    log('info', `📍 URL: http://${hostname}:${port}`);
    log('info', `🔌 Socket.IO: ws://${hostname}:${port}/socket.io/`);
    log('info', `🌍 Environment: Production`);
    log('info', `🔗 Socket URL: ${socketUrl}`);
    log('info', `📦 Next.js pages: ${pagesConfigured ? 'Static configured' : 'Fallback mode'}`);
    log('info', `✅ Ready for Coolify deployment with npm commands`);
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