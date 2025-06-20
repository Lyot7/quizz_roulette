// Configuration simplifiée sans variables d'environnement
// URL du serveur Socket.IO - adaptée automatiquement selon l'environnement
const getSocketUrl = () => {
  if (typeof window !== 'undefined') {
    // En développement local, toujours se connecter au port 4000
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'ws://localhost:4000';
    }
    // En production, utiliser la même origine que la page courante
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    return `${protocol}//${host}`;
  }
  // Côté serveur - fallback pour le développement
  return 'ws://localhost:4000';
};

export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

// Configuration de l'application
export const APP_CONFIG = {
  // Paramètres du jeu
  GAME: {
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 10,
    STARTING_POINTS: 7,
    MAX_ROUNDS: 10,
    TIME_PER_QUESTION: 30000, // 30 secondes
    ROULETTE_OPTIONS: [-8, -2, 0, 0, 0], // 3/5 chances de survie
  },

  // Paramètres réseau
  NETWORK: {
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000,
    RETRY_MAX_DELAY: 5000,
    REQUEST_TIMEOUT: 10000,
  },

  // Paramètres de l'interface
  UI: {
    TOAST_DURATION: 5000,
    ERROR_TOAST_DURATION: 7000,
    SUCCESS_TOAST_DURATION: 3000,
  },
} as const;

// Validation des variables d'environnement requises en production
if (process.env.NODE_ENV === 'production') {
  const required = ['NEXT_PUBLIC_SOCKET_URL'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable: ${missing.join(', ')}`);
  }
} 