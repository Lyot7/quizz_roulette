# 🚀 Guide de Déploiement - Roulette Russe Quiz

## ✅ Architecture Production Optimisée

Votre application a été **complètement restructurée** pour un déploiement optimal sur Coolify avec une architecture monorepo propre et un script de démarrage production dédié.

## 🏗️ Architecture Finale

### Structure Simplifiée
```
roulette_groupe_3_next/
├── client/                 # Next.js App (Frontend)
│   ├── src/app/           # Pages App Router
│   ├── src/components/    # Composants React
│   ├── src/hooks/         # Hooks personnalisés
│   ├── src/context/       # Contextes React
│   ├── src/config/        # Configuration
│   └── src/utils/         # Utilitaires
├── server/                # Express + Socket.IO (Backend)
│   ├── src/controllers/   # Contrôleurs de jeu
│   ├── src/services/      # Services métier
│   ├── src/data/          # Données (questions)
│   └── src/utils/         # Utilitaires
├── types/                 # Types TypeScript partagés
├── start-production.js    # Script de démarrage production
└── package.json          # Configuration monorepo
```

### Avantages de l'Architecture Finale
- ✅ **Serveur unifié** : Express + Socket.IO + Next.js sur le même port
- ✅ **Script production dédié** : Gestion automatique de l'environnement
- ✅ **Build automatique** : Avec postinstall
- ✅ **Types centralisés** : Partage TypeScript entre client/serveur
- ✅ **Configuration propre** : Import aliases cohérents
- ✅ **CORS sécurisé** : Configuration production spécifique

## 🌐 Configuration Coolify Finale

### Paramètres de Déploiement
```
Build Command: npm run build
Start Command: npm start
Port: 4000
Environment: production
```

### Health Check
```
URL: /health
Method: GET
Interval: 30s
Timeout: 10s
Retries: 3
```

### Variables d'Environnement
```
NODE_ENV=production (automatique)
PORT=4000 (optionnel, défaut: 4000)
```

## 🔧 Scripts Disponibles

### Développement
```bash
npm run dev          # Démarrage client + serveur
```

### Production
```bash
npm run build        # Build complet (server + client)
npm start           # Démarrage production (script dédié)
npm run clean       # Nettoyage des builds
```

### Tests
```bash
npm test            # Tests unitaires
npm run test:e2e    # Tests E2E Playwright
```

## 📋 Endpoints Disponibles

### API REST
- `GET /health` - Health check détaillé pour Coolify
- `GET /ping` - Test de connectivité

### Application
- `GET /` - Page d'accueil
- `GET /create` - Création de partie
- `GET /join` - Rejoindre une partie
- `GET /room/:roomId` - Salle de jeu
- `GET /offline` - Page hors-ligne

### WebSocket
- `ws://host:4000/socket.io/` - Communication temps réel

## 🎯 Logs de Démarrage Attendus

```
🚀 Starting Roulette Russe Quiz in PRODUCTION mode...
📁 Working directory: /app
🌍 Environment: production
🔧 Node version: v22.15.0
✅ All required files found
Starting Roulette Russe Quiz in PRODUCTION mode...
Client directory: /app/client
Next.js application prepared successfully
🚀 Server started successfully!
📍 URL: http://0.0.0.0:4000
🔌 Socket.IO: ws://0.0.0.0:4000/socket.io/
🌍 Environment: production
📁 Client directory: /app/client
✅ Ready for Coolify deployment
```

## 🔍 Tests de Validation

### Test Local Complet
```bash
# Nettoyage
npm run clean

# Installation et build
npm install

# Test du serveur production
npm start

# Tests des endpoints
curl http://localhost:4000/health
curl http://localhost:4000/ping
curl http://localhost:4000/
```

### Résultats Attendus
- ✅ Build sans erreur
- ✅ Serveur démarre en mode production
- ✅ Health check retourne JSON avec environment: "production"
- ✅ Ping retourne "pong"
- ✅ Page d'accueil accessible
- ✅ CORS configuré pour production

## 🚨 Résolution de Problèmes

### Erreur 502 Bad Gateway
```bash
# Vérifier le build
npm run clean
npm install

# Vérifier les logs de démarrage
# S'assurer que NODE_ENV=production est défini
```

### Erreur de Port
- Vérifier que le port 4000 est libre
- Vérifier la variable PORT dans Coolify

### Erreur de Fichiers
- Vérifier que `server/dist/server/src/index.js` existe
- Vérifier que `client/` existe
- Vérifier que `client/.next/` existe après build

### Erreur Next.js
- Vérifier que le build client s'est bien passé
- Vérifier les logs de compilation Next.js

## 📊 Monitoring

### Métriques Disponibles via /health
- Uptime du serveur
- Utilisation mémoire
- Connexions WebSocket actives
- Version de l'application
- Répertoire client utilisé

### Logs Importants
- Connexions/déconnexions WebSocket
- Création/rejoindre des salles
- Erreurs de jeu
- Performance des requêtes

## 🎉 Déploiement Réussi

Avec cette architecture finale, votre application devrait se déployer **parfaitement** sur Coolify avec :

- ✅ **Build automatique** lors de l'installation
- ✅ **Serveur unifié** sur un seul port
- ✅ **Mode production** automatique
- ✅ **Health checks** fonctionnels
- ✅ **WebSocket** temps réel
- ✅ **Interface Next.js** complète
- ✅ **Types TypeScript** partagés
- ✅ **Configuration propre** et maintenable
- ✅ **CORS sécurisé** pour production

## 🔗 URL de Production
https://roulette-next.xyz-agency.com

---

*Architecture optimisée et testée pour un déploiement fiable sur Coolify* 