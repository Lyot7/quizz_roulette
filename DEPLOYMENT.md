# Guide de Déploiement Production - Roulette Russe Quiz

## Problème identifié
L'erreur `/bin/bash: -c: option requires an argument` indique un problème de configuration dans le déploiement.

## Solution : Architecture séparée Client/Serveur

### Option 1 : Déploiement avec Docker Compose (Recommandé)

1. **Build et démarrage** :
```bash
docker-compose up --build -d
```

2. **Vérification** :
```bash
# Vérifier les logs
docker-compose logs -f

# Vérifier les services
docker-compose ps

# Tests de santé
curl http://localhost:4000/health  # Serveur
curl http://localhost:3000         # Client
```

### Option 2 : Déploiement séparé dans Coolify

#### Service Serveur (Port 4000)
- **Build Command** : `docker build --no-cache -f Dockerfile.server -t roulette-server .`
- **Start Command** : `docker run -p 4000:4000 roulette-server`
- **Port** : 4000
- **Health Check** : `/health`

#### Service Client (Port 3000)
- **Build Command** : `docker build --no-cache -f Dockerfile.client -t roulette-client .`
- **Start Command** : `docker run -p 3000:3000 roulette-client`
- **Port** : 3000
- **Health Check** : `/`

### Variables d'environnement
```bash
NODE_ENV=production
PORT=4000  # ou 3000 selon le service
NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com
```

## Structure des fichiers

```
├── Dockerfile.server      # Serveur Express + Socket.IO
├── Dockerfile.client      # Client Next.js
├── docker-compose.yml     # Orchestration
├── start.sh              # Script démarrage serveur
├── start-client.sh       # Script démarrage client
└── DEPLOYMENT.md         # Ce guide
```

## Vérification du déploiement

### 1. Logs attendus - Serveur
```
=== Starting Roulette Russe Quiz Server ===
Node version: v18.x.x
NPM version: x.x.x
Working directory: /app
Environment: production
Port: 4000
Socket URL: https://roulette-next.xyz-agency.com
Server build found, starting...
Starting server on port 4000...
🚀 Server started successfully!
📍 URL: http://0.0.0.0:4000
🔌 Socket.IO: ws://0.0.0.0:4000/socket.io/
🌍 Environment: Production
```

### 2. Logs attendus - Client
```
=== Starting Roulette Russe Quiz Client ===
Node version: v18.x.x
NPM version: x.x.x
Working directory: /app
Environment: production
Port: 3000
Socket URL: https://roulette-next.xyz-agency.com
Next.js build found, starting...
Starting Next.js on port 3000...
```

### 3. Tests de santé
```bash
# Serveur API
curl https://roulette-next.xyz-agency.com/health
# Réponse attendue : {"status":"ok","environment":"production",...}

# Client Next.js
curl https://roulette-next.xyz-agency.com/
# Réponse attendue : Page HTML de l'application
```

## Résolution des problèmes

### Erreur bash
- ✅ **Corrigé** : Scripts de démarrage explicites
- ✅ **Corrigé** : Installation de bash dans Alpine

### Erreur Next.js
- ✅ **Corrigé** : Mode standalone configuré
- ✅ **Corrigé** : Architecture séparée client/serveur

### Erreur Socket.IO
- ✅ **Corrigé** : CORS configuré pour production
- ✅ **Corrigé** : Variables d'environnement correctes

## Commandes de debug

```bash
# Vérifier les conteneurs
docker ps

# Logs en temps réel
docker-compose logs -f

# Entrer dans un conteneur
docker exec -it <container_id> sh

# Vérifier les fichiers
docker exec -it <container_id> ls -la

# Tester les ports
docker exec -it <container_id> wget -O- http://localhost:4000/health
```

## Configuration Coolify finale

1. **Déployer le serveur** sur le port 4000
2. **Déployer le client** sur le port 3000
3. **Configurer le reverse proxy** pour router les requêtes
4. **Vérifier les health checks** fonctionnent

## Support

En cas de problème, vérifiez :
1. Les logs des conteneurs
2. Les health checks
3. La connectivité réseau
4. Les variables d'environnement 