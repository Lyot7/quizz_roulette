import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { RoomService } from './services/roomService';
import { registerGameHandlers } from './controllers/gameController';
import cors from 'cors';

const app = express();
const server = http.createServer(app);

// Mode par défaut : production. Pour le dev, décommente la ligne suivante si besoin.
// const isDevelopment = true;

// Détection dynamique de l'origine autorisée (local ou prod)
function getAllowedOrigin(req: any) {
  const origin = req.headers.origin;
  if (origin && origin.includes('localhost:3000')) {
    return 'http://localhost:3000';
  }
  return 'https://roulette-next.xyz-agency.com';
}

// Middleware CORS dynamique
app.use(cors({
  origin: (origin, callback) => {
    const allowedOrigin = origin && origin.includes('localhost:3000')
      ? 'http://localhost:3000'
      : 'https://roulette-next.xyz-agency.com';
    callback(null, allowedOrigin);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware pour les headers de sécurité
app.use((req, res, next) => {
  // Headers de sécurité de base
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  // CSP header
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob:; " +
    "font-src 'self'; " +
    "connect-src 'self' wss://roulette-next.xyz-agency.com; " +
    "manifest-src 'self'; " +
    "worker-src 'self' blob:;"
  );
  
  next();
});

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
{
  const rootDir = path.resolve(__dirname, '../..');
  const clientBuildPath = path.join(rootDir, 'client/.next');
  const clientPublicPath = path.join(rootDir, 'client/public');

  // Log des chemins pour debug
  console.log('Root directory:', rootDir);
  console.log('Client build path:', clientBuildPath);
  console.log('Client public path:', clientPublicPath);
  
  // Vérifie si les dossiers existent
  if (!require('fs').existsSync(clientBuildPath)) {
    console.error('Client build directory not found:', clientBuildPath);
  }
  if (!require('fs').existsSync(clientPublicPath)) {
    console.error('Client public directory not found:', clientPublicPath);
  }

  // Sert les assets statiques Next.js
  app.use('/_next', express.static(path.join(clientBuildPath, 'static')));
  app.use('/public', express.static(clientPublicPath));
  app.use('/icons', express.static(path.join(clientPublicPath, 'icons')));

  // Sert le manifest et le service worker
  app.get('/manifest.json', (req, res) => {
    res.sendFile(path.join(clientPublicPath, 'manifest.json'));
  });
  app.get('/sw.js', (req, res) => {
    res.sendFile(path.join(clientPublicPath, 'sw.js'));
  });

  // Sert le favicon
  app.get('/favicon.ico', (req, res) => {
    res.sendFile(path.join(clientPublicPath, 'favicon.ico'));
  });

  // Catch-all : renvoie index.html pour le routing Next.js
  app.get('*', (req, res) => {
    // Essayer de servir le fichier HTML correspondant à la route
    let filePath;
    
    if (req.path === '/') {
      // Page d'accueil
      filePath = path.join(clientBuildPath, 'server/app/index.html');
    } else {
      // Autres pages - Next.js 15 génère les fichiers directement dans server/app/
      const routePath = req.path.replace(/^\//, ''); // Enlever le slash initial
      filePath = path.join(clientBuildPath, 'server/app', `${routePath}.html`);
    }
    
    console.log('Attempting to serve:', filePath);
    
    // Vérifie si le fichier existe
    if (require('fs').existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      // Fallback : essayer le fichier index.html dans le dossier public
      const fallbackPath = path.join(clientPublicPath, 'index.html');
      console.log('File not found, trying fallback:', fallbackPath);
      
      if (require('fs').existsSync(fallbackPath)) {
        res.sendFile(fallbackPath);
      } else {
        // Dernier fallback : renvoyer une page d'erreur simple
        console.error('No fallback file found');
        res.status(404).send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Page non trouvée</title>
              <meta charset="utf-8">
            </head>
            <body>
              <h1>Page non trouvée</h1>
              <p>La page demandée n'existe pas.</p>
              <a href="/">Retour à l'accueil</a>
            </body>
          </html>
        `);
      }
    }
  });
}
// --- FIN SERVE NEXT.JS BUILD ---

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || origin.includes('localhost:3000')) {
        callback(null, 'http://localhost:3000');
      } else {
        callback(null, 'https://roulette-next.xyz-agency.com');
      }
    },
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

const PORT = Number(process.env.PORT) || 4000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Socket.IO server running on port ${PORT}`);
  console.log('Environment: Production (forced)');
  console.log(`WebSocket path: /socket.io/`);
  console.log(`Transports: websocket, polling`);
  console.log(`Server listening on all interfaces (0.0.0.0)`);
}); 