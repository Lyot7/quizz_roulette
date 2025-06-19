# Quiz Roulette Russe – Déploiement & Utilisation

## Structure du projet

- `/client` : Frontend Next.js (React, PWA)
- `/server` : Backend Node.js + Socket.IO (logique du jeu, WebSocket, API)
- `/types` : Types TypeScript partagés
- `/server/src/data/questions.json` : Source unique des questions du quiz

## 🚀 Démarrage Rapide

### 1. Installation et Configuration

```bash
# Installer les dépendances
npm install

# Configuration automatique des variables d'environnement
npm run setup

# Démarrer le développement
npm run dev
```

### 2. Configuration Manuelle (si nécessaire)

Si vous préférez configurer manuellement :

#### Client
```bash
# Copier le fichier d'exemple
cp client/env.example client/.env.local
```

#### Serveur
```bash
# Copier le fichier d'exemple
cp server/env.example server/.env
```

## Configuration des Variables d'Environnement

### Développement

Les fichiers `.env.local` (client) et `.env` (serveur) sont créés automatiquement avec les bonnes valeurs par défaut :

- **Client** : `client/.env.local`
- **Serveur** : `server/.env`

### Production

Configurez ces variables dans votre plateforme de déploiement (Coolify) :

#### Client
```bash
NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com
NEXT_PUBLIC_APP_URL=https://roulette-next.xyz-agency.com
NODE_ENV=production
```

#### Serveur
```bash
NODE_ENV=production
PORT=4000
HOSTNAME=0.0.0.0
LOG_LEVEL=info
CORS_ORIGIN=https://roulette-next.xyz-agency.com
JWT_SECRET=your-super-secure-production-secret-key
ENABLE_METRICS=true
```

## Développement local

- Frontend : http://localhost:3000
- Backend : http://localhost:4000

```bash
# Démarrer tout en même temps
npm run dev

# Ou séparément
# Terminal 1 : Serveur
cd server && npm run dev

# Terminal 2 : Client
cd client && npm run dev
```

## Build & Production

```bash
# Build complet
npm run build

# Démarrer en production
npm run start
```

- Le serveur Node.js sert aussi le front Next.js buildé
- Tout est accessible sur le port 4000 (ou `process.env.PORT`)

## Tests

```bash
# Tests unitaires
npm test

# Tests E2E avec Playwright
npm run test:e2e
```

## Points importants
- **Questions** : stockées uniquement côté serveur (`server/src/data/questions.json`)
- **Types** : partagés dans `/types`, jamais dupliqués
- **Un seul port en production** : le serveur Node.js sert aussi le front
- **WebSocket** : géré par Socket.IO sur le même port
- **PWA** : le front est compatible PWA (manifest, service worker)
- **Gestion d'erreurs** : système centralisé avec codes d'erreur typés
- **Retry automatique** : reconnexion automatique en cas de perte de connexion
- **Logging configurable** : niveaux de log adaptatifs selon l'environnement
- **Sécurité renforcée** : CORS, CSP, headers de sécurité

## Déploiement (VPS, Docker, Railway, Render, etc.)
1. Cloner le repo
2. Configurer les variables d'environnement de production
3. Installer les dépendances (`npm install`)
4. Builder (`npm run build`)
5. Lancer (`npm run start`)

## Dépannage

### Erreurs courantes

1. **"Missing required environment variable"**
   - Exécutez `npm run setup` pour configurer automatiquement
   - Vérifiez que les fichiers `.env.local` et `.env` existent

2. **"Connection refused"**
   - Vérifiez que le serveur est démarré sur le port 4000
   - Vérifiez que `NEXT_PUBLIC_SOCKET_URL` pointe vers `http://localhost:4000`

3. **"Socket connection failed"**
   - Vérifiez les logs du serveur avec `LOG_LEVEL=debug`
   - Vérifiez que CORS est correctement configuré

### Logs de débogage

```bash
# Client avec logs détaillés
DEBUG=* npm run dev --workspace=client

# Serveur avec logs détaillés
LOG_LEVEL=debug npm run dev --workspace=server
```

📖 **Guide complet** : [ENV_SETUP.md](./ENV_SETUP.md)

---

**Contact** : [Votre nom ou équipe] 