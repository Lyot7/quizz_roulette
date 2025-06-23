# Quiz Roulette Russe - Groupe 3

Application Next.js + Node.js/Socket.IO pour un jeu de quiz multijoueur avec mécanique de "roulette russe".

## 🚀 Déploiement Production

### Problème résolu
L'erreur `/bin/bash: -c: option requires an argument` a été corrigée en séparant l'architecture client/serveur.

### Architecture de Production
- **Serveur** : Node.js + Express + Socket.IO (Port 4000)
- **Client** : Next.js standalone (Port 3000)
- **Communication** : WebSocket entre client et serveur

### Déploiement avec Coolify

#### Option 1 : Docker Compose (Recommandé)
```bash
# Dans Coolify, utiliser le fichier docker-compose.yml
docker-compose up --build -d
```

#### Option 2 : Services séparés
1. **Service Serveur** (Port 4000)
   - Build: `docker build --no-cache -f Dockerfile.server -t roulette-server .`
   - Start: `docker run -p 4000:4000 roulette-server`
   - Health: `/health`

2. **Service Client** (Port 3000)
   - Build: `docker build --no-cache -f Dockerfile.client -t roulette-client .`
   - Start: `docker run -p 3000:3000 roulette-client`
   - Health: `/`

### Variables d'environnement
```bash
NODE_ENV=production
PORT=4000  # ou 3000 selon le service
NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com
```

## 🧪 Tests

### Tests locaux
```bash
# Tests unitaires
npm test

# Tests E2E dev
npm run test:e2e:dev

# Tests E2E prod
npm run test:e2e:prod

# Test production local
./test-production.sh
```

### Tests Playwright
- **Dev** : `tests/e2e/dev/` - Tests contre localhost:3000/4000
- **Prod** : `tests/e2e/prod/` - Tests contre production
- **Configuration** : `playwright.dev.config.ts` et `playwright.prod.config.ts`

## 🏗️ Structure du projet

```
├── client/                 # Application Next.js
│   ├── src/
│   │   ├── app/           # Pages Next.js 13+
│   │   ├── components/    # Composants React
│   │   ├── hooks/         # Hooks personnalisés
│   │   └── context/       # Contextes React
│   └── public/            # Assets statiques
├── server/                # Serveur Node.js + Socket.IO
│   ├── src/
│   │   ├── controllers/   # Contrôleurs Socket.IO
│   │   ├── services/      # Services métier
│   │   └── data/          # Données (questions)
├── types/                 # Types TypeScript partagés
├── tests/                 # Tests Playwright E2E
├── Dockerfile.server      # Image serveur
├── Dockerfile.client      # Image client
└── docker-compose.yml     # Orchestration
```

## 🎮 Règles du jeu

- Chaque joueur commence à 7 points
- Questions à choix multiples
- Bonne réponse : +1 point
- Mauvaise réponse : choix entre perdre 1 point OU jouer à la roulette russe
- Roulette russe : aléatoire (rien, -2, -8, ou devenir cible)
- Cible : peut être visée par d'autres joueurs
- Bouclier : protection temporaire pour les cibles qui répondent correctement

## 🔧 Développement

### Prérequis
- Node.js 18+
- npm ou yarn
- Docker (pour les tests de production)

### Installation
```bash
# Installer les dépendances
npm install
cd client && npm install
cd ../server && npm install

# Variables d'environnement
cp .env.example .env
```

### Démarrage local
```bash
# Terminal 1 - Serveur
cd server && npm run dev

# Terminal 2 - Client
cd client && npm run dev
```

### Build
```bash
# Build serveur
cd server && npm run build

# Build client
cd client && npm run build
```

## 📊 Monitoring

### Health Checks
- **Serveur** : `GET /health` - Informations détaillées
- **Client** : `GET /` - Page d'accueil

### Logs
```bash
# Serveur
docker logs roulette-server

# Client
docker logs roulette-client

# Tous les services
docker-compose logs -f
```

## 🚨 Troubleshooting

### Erreur bash
- ✅ **Corrigé** : Scripts de démarrage explicites
- ✅ **Corrigé** : Installation de bash dans Alpine

### Erreur Next.js
- ✅ **Corrigé** : Mode standalone configuré
- ✅ **Corrigé** : Architecture séparée client/serveur

### Erreur Socket.IO
- ✅ **Corrigé** : CORS configuré pour production
- ✅ **Corrigé** : Variables d'environnement correctes

## 📝 Notes importantes

- **Architecture séparée** : Client et serveur dans des conteneurs distincts
- **WebSockets** : Communication temps réel via Socket.IO
- **Pas de base de données** : Questions stockées en JSON
- **PWA** : Support installation progressive (désactivé temporairement)
- **Tests robustes** : Playwright avec sélecteurs data-testid

## 🔄 Mise à jour

1. Pousser les changements sur Git
2. Coolify détectera automatiquement les changements
3. Les builds Docker seront relancés
4. Les conteneurs seront redémarrés

## 📞 Support

En cas de problème :
1. Vérifier les logs des conteneurs
2. Tester les health checks
3. Vérifier la connectivité réseau
4. Consulter le guide de déploiement (`DEPLOYMENT.md`)
