# 🎲 Roulette Russe Quiz

Application multijoueur de quiz avec mécanique de "roulette russe" développée en Next.js et Node.js/Socket.IO.

## 🚀 Architecture

**Configuration unifiée** : Une seule image Docker contenant :
- **Serveur Express + Socket.IO** (API et WebSocket)
- **Application Next.js** (Interface utilisateur)
- **Port unique** : 4000

## 📋 Structure du projet

```
roulette_groupe_3_next/
├── client/                # Application Next.js
│   ├── src/app/          # Pages et composants
│   ├── src/components/   # Composants réutilisables
│   ├── src/context/      # Contextes React
│   └── public/           # Assets statiques
├── server/               # Serveur Node.js + Socket.IO
│   ├── src/
│   │   ├── controllers/  # Contrôleurs Socket.IO
│   │   ├── services/     # Services métier
│   │   └── data/         # Données (questions)
├── types/                # Types TypeScript partagés
├── tests/                # Tests Playwright E2E
├── Dockerfile            # Image Docker unifiée
└── start.sh              # Script de démarrage
```

## 🎮 Règles du jeu

- Chaque joueur commence à 7 points
- Questions à choix multiples
- **Bonne réponse** : +1 point
- **Mauvaise réponse** : choix entre perdre 1 point OU jouer à la roulette russe
- **Roulette russe** : aléatoire (rien, -2, -8, ou devenir cible)
- **Cible** : peut être visée par d'autres joueurs
- **Bouclier** : protection temporaire pour les cibles qui répondent correctement

## 🔧 Développement local

### Prérequis
- Node.js 18+
- npm

### Installation
```bash
# Installer les dépendances
npm install
cd client && npm install
cd ../server && npm install
```

### Démarrage
```bash
# Démarrage séparé (développement)
# Terminal 1 - Serveur
cd server && npm run dev

# Terminal 2 - Client  
cd client && npm run dev
```

### Build
```bash
# Build complet
npm run build
```

## 🐳 Déploiement avec Coolify

### ❌ Problème 503 - Solution

L'erreur 503 était causée par des **configurations multiples conflictuelles**. 

**✅ Solution appliquée** : Configuration unifiée simplifiée.

### Configuration Coolify recommandée

**Si vous avez accès à l'interface Coolify** :
- **Build Command** : `docker build --no-cache -t roulette-russe .`
- **Start Command** : `docker run -p 4000:4000 roulette-russe`
- **Port** : `4000`
- **Health Check URL** : `/health`
- **Health Check Method** : `GET`
- **Environment** : `production`

**Variables d'environnement (optionnelles)** :
```bash
NODE_ENV=production
PORT=4000
NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com
```

### Test en local (pour votre formateur)

```bash
# Test de la configuration Coolify
./test-unified.sh
```

### Endpoints disponibles

- **`GET /health`** - Health check détaillé (pour Coolify)
- **`GET /ping`** - Test simple de réponse  
- **`GET /`** - Application Next.js complète
- **`WebSocket /socket.io/`** - Communication temps réel

### Logs attendus au démarrage

```
=== Starting Roulette Russe Quiz Application ===
Node version: v18.x.x
Environment: production
Port: 4000
✅ Server build found
Starting unified application on port 4000...
🚀 Server started successfully!
📍 URL: http://0.0.0.0:4000
🔌 Socket.IO: ws://0.0.0.0:4000/socket.io/
🌍 Environment: Production
```

## 🚨 Troubleshooting

### Erreur 503 Service Unavailable

1. **Vérifier le port** : L'application doit tourner sur le port 4000
2. **Vérifier les logs** : Consulter les logs du conteneur dans Coolify
3. **Tester les health checks** : `curl https://roulette-next.xyz-agency.com/health`
4. **Vérifier le build** : Le build doit réussir sans erreur

### Commandes de debug

```bash
# Test local
./test-unified.sh

# Build manuel 
docker build --no-cache -t roulette-russe .

# Test manuel
docker run -p 4000:4000 -e NODE_ENV=production roulette-russe

# Vérifier les endpoints
curl http://localhost:4000/health
curl http://localhost:4000/ping
curl http://localhost:4000/
```

## 📱 Fonctionnalités

### Implémentées ✅
- Création de partie (room)
- Inscription des joueurs (pseudo + photo)
- WebSocket pour la gestion des points et états
- Accès refusé si éliminé/non inscrit
- Rooms multiples simultanées
- Questions/réponses dans le désordre
- Page hors-ligne
- Logique de la roulette russe complète
- Système de cible et bouclier

### Bonus (si temps) 🎯
- Notification push
- Installation PWA
- Changement de règles dynamique
- Blocage anti-triche
- Export CSV des stats

## 🧪 Tests

```bash
# Tests E2E Playwright
npm run test:e2e

# Tests de développement
npm run test:e2e:dev

# Tests de production
npm run test:e2e:prod
```

## 🔗 Liens

- **Production** : https://roulette-next.xyz-agency.com/
- **Repository** : Projet d'école hébergé par le formateur

---

*Projet développé dans le cadre de la formation à MyDigitalSchool*
