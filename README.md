# Quiz Roulette Russe – Déploiement & Utilisation

## Structure du projet

- `/client` : Frontend Next.js (React, PWA)
- `/server` : Backend Node.js + Socket.IO (logique du jeu, WebSocket, API)
- `/types` : Types TypeScript partagés
- `/server/src/data/questions.json` : Source unique des questions du quiz

## Installation (dev & prod)

```bash
# À la racine du repo
npm install
```

## Développement local

- Frontend : http://localhost:3000
- Backend : http://localhost:4000

```bash
npm run dev
```

## Build & Production (un seul port)

```bash
npm run build
npm run start
```
- Le serveur Node.js sert aussi le front Next.js buildé
- Tout est accessible sur le port 4000 (ou `process.env.PORT`)

## Points importants
- **Questions** : stockées uniquement côté serveur (`server/src/data/questions.json`)
- **Types** : partagés dans `/types`, jamais dupliqués
- **Un seul port en production** : le serveur Node.js sert aussi le front
- **WebSocket** : géré par Socket.IO sur le même port
- **PWA** : le front est compatible PWA (manifest, service worker)

## Déploiement (VPS, Docker, Railway, Render, etc.)
1. Cloner le repo
2. Installer les dépendances (`npm install`)
3. Builder (`npm run build`)
4. Lancer (`npm run start`)

---

**Contact** : [Votre nom ou équipe] 