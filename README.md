# 🎲 Roulette Russe Quiz

Un jeu multijoueur de quiz en temps réel avec mécaniques de "roulette russe" développé avec Next.js et Socket.IO.

## 🏗️ Architecture

### Monorepo Structure
```
roulette_groupe_3_next/
├── client/                 # Application Next.js (Frontend)
│   ├── src/
│   │   ├── app/           # Pages App Router
│   │   ├── components/    # Composants React réutilisables
│   │   ├── hooks/         # Hooks personnalisés
│   │   ├── context/       # Contextes React
│   │   ├── config/        # Configuration
│   │   └── utils/         # Utilitaires
│   └── package.json
├── server/                # API Express + Socket.IO (Backend)
│   ├── src/
│   │   ├── controllers/   # Contrôleurs de jeu
│   │   ├── services/      # Services métier
│   │   ├── data/          # Données (questions)
│   │   └── utils/         # Utilitaires
│   └── package.json
├── types/                 # Types TypeScript partagés
└── package.json          # Configuration monorepo
```

### Stack Technique
- **Frontend**: Next.js 15 + TypeScript + Tailwind CSS
- **Backend**: Express.js + Socket.IO + TypeScript
- **Communication**: WebSocket temps réel
- **Déploiement**: Coolify (Node.js)
- **Monorepo**: npm workspaces

### Architecture Propre
- ✅ **Composants réutilisables** : PlayerForm, RoomList, Toast
- ✅ **Hooks personnalisés** : usePlayerForm, useAvailableRooms, useSocket
- ✅ **Services centralisés** : antiCheatService, notificationService
- ✅ **Types partagés** : Centralisés dans `/types`
- ✅ **Pas de duplication** : Code factorié et réutilisable
- ✅ **Imports aliasés** : @/components, @/hooks, @/types
- ✅ **Code production-ready** : Console.log supprimés, gestion d'erreurs

## 🚀 Démarrage Rapide

### Développement
```bash
# Installation des dépendances
npm install

# Démarrage en mode développement
npm run dev
```

### Production
```bash
# Build de production
npm run build

# Démarrage en production
npm start
```

## 🎮 Règles du Jeu

### Points de Départ
- Chaque joueur commence avec **7 points**

### Mécaniques
- **Bonne réponse**: +1 point
- **Mauvaise réponse**: Choix entre:
  - Perdre 1 point
  - Jouer à la roulette russe (aléatoire: rien, -2, -8, ou devenir cible)
  - Viser la cible (si révélée)

### Système de Cible
- Un joueur peut devenir "cible" via la roulette
- Les autres joueurs peuvent viser la cible (-1 point à la cible)
- La cible gagne un bouclier temporaire si elle répond correctement

## 🌐 Déploiement

### Configuration Coolify
- **Build Command**: `npm run build`
- **Start Command**: `npm start`
- **Port**: 4000
- **Health Check**: `/health`

### Variables d'Environnement
- `NODE_ENV=production`
- `PORT=4000` (optionnel, défaut: 4000)

## 🧪 Tests

```bash
# Tests unitaires
npm test

# Tests E2E Playwright
npm run test:e2e

# Tests E2E en mode développement
npm run test:e2e:dev
```

## 📁 Structure des Types

Les types TypeScript sont centralisés dans `/types` et partagés entre client et serveur:
- `game.ts` - Types de jeu
- `room.ts` - Types de salles
- `socket.ts` - Types Socket.IO
- `quiz.ts` - Types de quiz

## 🔧 Scripts Disponibles

- `npm run dev` - Développement (client + serveur)
- `npm run build` - Build de production
- `npm start` - Démarrage production
- `npm run clean` - Nettoyage des builds
- `npm test` - Tests unitaires
- `npm run test:e2e` - Tests E2E

## 🌍 URL de Production
https://roulette-next.xyz-agency.com

## 📝 Fonctionnalités

### ✅ Implémentées
- Création et gestion de salles
- Inscription des joueurs avec photo
- Questions/réponses en temps réel
- Système de points et roulette russe
- Mécaniques de cible
- WebSocket pour synchronisation
- Interface responsive
- Architecture propre et modulaire

### 🚀 Futures (Bonus)
- Notifications push
- Installation PWA
- Règles dynamiques
- Anti-triche
- Export CSV des stats

## 🤝 Contribution

Ce projet suit une architecture monorepo avec séparation stricte des responsabilités. Consultez les règles dans `.cursorrules` pour les bonnes pratiques de développement.

## ✨ Bonnes Pratiques Appliquées

- **Code DRY** : Aucune duplication de logique
- **Composants réutilisables** : PlayerForm, RoomList, etc.
- **Hooks personnalisés** : Logique métier externalisée
- **Services centralisés** : Anti-triche, notifications
- **Types partagés** : TypeScript strict avec types centralisés
- **Architecture modulaire** : Séparation claire des responsabilités
- **Code production-ready** : Console.log supprimés, gestion d'erreurs robuste
