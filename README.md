# 🎲 Roulette Russe Quiz

Application multijoueur de quiz avec mécanique de "roulette russe" développée en Next.js et Node.js/Socket.IO.

## 🚀 Architecture

**Configuration unifiée et simplifiée** :
- **Serveur Express + Socket.IO** (API et WebSocket)
- **Application Next.js** intégrée (Interface utilisateur)
- **Port unique** : 4000
- **Aucune variable d'environnement** nécessaire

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
└── start.sh              # Script de démarrage (Docker)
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

### Build et démarrage production
```bash
# Build complet
npm run build

# Démarrage production
npm start
```

## 🐳 Déploiement avec Coolify

### ✅ Solution finale pour l'erreur 503

**Problème résolu** : Configuration simplifiée sans variables d'environnement.

### Configuration Coolify recommandée

- **Build Command** : `npm run build`
- **Start Command** : `npm start`
- **Port** : `4000`
- **Health Check URL** : `/health`
- **Health Check Method** : `GET`
- **Environment** : `production`

### 🎯 Aucune variable d'environnement nécessaire !

Toutes les valeurs sont hardcodées :
- Port : `4000`
- Environment : `production`
- Socket URL : `https://roulette-next.xyz-agency.com`
- CORS : autorisé pour toutes les origines

### Test en local

```bash
# Test complet de la configuration Coolify
./test-npm.sh
```

### Endpoints disponibles

- **`GET /health`** - Health check détaillé (pour Coolify)
- **`GET /ping`** - Test simple de réponse  
- **`GET /`** - Application Next.js complète
- **`WebSocket /socket.io/`** - Communication temps réel

### Logs attendus au démarrage

```
🚀 Server started successfully!
📍 URL: http://0.0.0.0:4000
🔌 Socket.IO: ws://0.0.0.0:4000/socket.io/
🌍 Environment: Production
🔗 Socket URL: https://roulette-next.xyz-agency.com
✅ Ready for Coolify deployment with npm commands
```

## 🚨 Troubleshooting

### Erreur 503 Service Unavailable ✅ RÉSOLUE

1. **✅ Chemin corrigé** : `npm start` utilise le bon chemin vers le fichier compilé
2. **✅ Variables supprimées** : Aucune variable d'environnement nécessaire
3. **✅ Configuration simplifiée** : Une seule méthode de déploiement
4. **✅ CORS ouvert** : Autorisé pour toutes les origines

### Commandes de debug

```bash
# Test local complet
./test-npm.sh

# Build manuel 
npm run build

# Vérifier les fichiers compilés
ls -la server/dist/server/src/

# Test manuel
npm start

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
