# 🚀 Guide de Déploiement - Roulette Russe Quiz

## ✅ Architecture Nettoyée et Optimisée

Votre application a été **complètement restructurée** pour un déploiement optimal sur Coolify avec une architecture monorepo propre.

## 🏗️ Nouvelle Architecture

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
└── package.json          # Configuration monorepo
```

### Avantages de la Nouvelle Architecture
- ✅ **Serveur unifié** : Express + Socket.IO + Next.js sur le même port
- ✅ **Build simplifié** : Plus de Docker, déploiement Node.js natif
- ✅ **Types centralisés** : Partage TypeScript entre client/serveur
- ✅ **Scripts optimisés** : Build automatique avec postinstall
- ✅ **Configuration propre** : Import aliases cohérents

## 🌐 Configuration Coolify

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
NODE_ENV=production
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
npm start           # Démarrage production
npm run clean       # Nettoyage des builds
```

### Tests
```bash
npm test            # Tests unitaires
npm run test:e2e    # Tests E2E Playwright
```

## 📋 Endpoints Disponibles

### API REST
- `GET /health` - Health check pour Coolify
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
Starting Roulette Russe Quiz in PRODUCTION mode...
Next.js application prepared successfully
🚀 Server started successfully!
📍 URL: http://0.0.0.0:4000
🔌 Socket.IO: ws://0.0.0.0:4000/socket.io/
🌍 Environment: production
✅ Ready for Coolify deployment
```

## 🔍 Tests de Validation

### Test Local Complet
```bash
# Nettoyage
npm run clean

# Installation et build
npm install

# Test du serveur
npm start

# Tests des endpoints
curl http://localhost:4000/health
curl http://localhost:4000/ping
curl http://localhost:4000/
```

### Résultats Attendus
- ✅ Build sans erreur
- ✅ Serveur démarre sur port 4000
- ✅ Health check retourne JSON valide
- ✅ Ping retourne "pong"
- ✅ Page d'accueil accessible

## 🚨 Résolution de Problèmes

### Erreur de Build
```bash
# Nettoyer et rebuilder
npm run clean
npm install
```

### Erreur de Port
- Vérifier que le port 4000 est libre
- Vérifier la variable PORT dans Coolify

### Erreur de Health Check
- Vérifier que le serveur démarre correctement
- Vérifier les logs de démarrage

### Erreur WebSocket
- Vérifier que Socket.IO est configuré
- Vérifier les logs de connexion

## 📊 Monitoring

### Métriques Disponibles
- Uptime du serveur
- Utilisation mémoire
- Connexions WebSocket actives
- Version de l'application

### Logs Importants
- Connexions/déconnexions WebSocket
- Création/rejoindre des salles
- Erreurs de jeu
- Performance des requêtes

## 🎉 Déploiement Réussi

Avec cette nouvelle architecture, votre application devrait se déployer **parfaitement** sur Coolify avec :

- ✅ **Build automatique** lors de l'installation
- ✅ **Serveur unifié** sur un seul port
- ✅ **Health checks** fonctionnels
- ✅ **WebSocket** temps réel
- ✅ **Interface Next.js** complète
- ✅ **Types TypeScript** partagés
- ✅ **Configuration propre** et maintenable

## 🔗 URL de Production
https://roulette-next.xyz-agency.com

---

*Architecture optimisée pour un déploiement fiable et maintenable sur Coolify* 