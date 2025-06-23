# Guide de Déploiement - Roulette Russe Quiz

## Configuration Simplifiée avec Docker

Ce projet utilise une configuration Docker simplifiée pour éviter les problèmes de déploiement.

## 🐳 Déploiement avec Docker

### Build de l'image
```bash
docker build --no-cache -t roulette-russe .
```

### Lancement du conteneur
```bash
docker run -p 4000:4000 roulette-russe
```

## 🚀 Configuration Coolify

### Paramètres recommandés :
- **Port** : 4000
- **Environment** : production
- **Build Command** : `docker build --no-cache -t roulette-russe .`
- **Start Command** : `docker run -p 4000:4000 roulette-russe`
- **Health Check URL** : `/health`
- **Health Check Method** : GET
- **Health Check Interval** : 30s
- **Health Check Timeout** : 10s
- **Health Check Retries** : 3

### Variables d'environnement (optionnelles)
- `NODE_ENV=production` (déjà défini dans Dockerfile)
- `PORT=4000` (déjà défini dans Dockerfile)
- `NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com` (optionnel)

## 🔍 Endpoints de santé disponibles

### `/health` - Informations détaillées
```json
{
  "status": "ok",
  "timestamp": "2025-06-23T15:13:45.189Z",
  "environment": "production",
  "version": "1.0.0",
  "uptime": 17.591498925,
  "memory": {
    "rss": 101261312,
    "heapTotal": 44810240,
    "heapUsed": 40973528,
    "external": 3656520,
    "arrayBuffers": 597468
  },
  "socketConnections": 0
}
```

### `/ping` - Test simple
```json
{
  "pong": true,
  "timestamp": "2025-06-23T15:13:45.189Z"
}
```

## 🧪 Tests locaux

### Test du build
```bash
npm run build:test
```

### Test avec Docker
```bash
# Build
docker build --no-cache -t roulette-russe .

# Test local
docker run -d --name test-roulette -p 4001:4000 roulette-russe

# Vérification
curl http://localhost:4001/health
curl http://localhost:4001/

# Nettoyage
docker stop test-roulette && docker rm test-roulette
```

## 🔧 Architecture

### Structure du conteneur
```
/app/
├── .next/           # Build Next.js
├── public/          # Assets statiques
├── server/
│   ├── dist/        # Build du serveur
│   └── node_modules/
├── types/           # Types TypeScript partagés
└── node_modules/    # Dépendances Next.js
```

### Ports
- **4000** : Serveur Node.js + Socket.IO + Next.js

### Technologies
- **Frontend** : Next.js 15.3.2
- **Backend** : Node.js + Socket.IO
- **Build** : TypeScript + Webpack
- **Container** : Docker multi-stage

## 🚨 Troubleshooting

### Erreur 503
- Vérifier que le port 4000 est bien exposé dans Coolify
- Vérifier les logs du conteneur
- Tester l'endpoint `/health`

### Build échoue
- Vérifier que Docker est disponible
- Vérifier l'espace disque
- Nettoyer les images Docker : `docker system prune`

### Health check échoue
- Vérifier que le serveur démarre correctement
- Vérifier les logs : `docker logs <container-id>`
- Tester manuellement : `curl http://localhost:4000/health`

### WebSocket ne fonctionne pas
- Vérifier que le port 4000 est accessible
- Vérifier la configuration CORS
- Tester la connexion Socket.IO

## 📝 Notes importantes

- Le serveur Node.js + Socket.IO tourne sur le port 4000
- Next.js est servi par le même serveur en production
- Les WebSockets fonctionnent sur le même port
- Aucune variable d'environnement n'est nécessaire pour le fonctionnement de base
- Le conteneur est optimisé pour la production avec des builds multi-stage

## 🔄 Mise à jour

Pour mettre à jour l'application :
1. Pousser les changements sur Git
2. Coolify détectera automatiquement les changements
3. Le build Docker sera relancé
4. Le conteneur sera redémarré avec la nouvelle version 