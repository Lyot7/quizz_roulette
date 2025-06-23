# 🔧 Corrections Production - Quiz Roulette Russe

## ❌ Problème identifié
Erreur `/bin/bash: -c: option requires an argument` en production

## ✅ Solution implémentée

### 1. Architecture séparée Client/Serveur
- **Avant** : Un seul conteneur tentant de servir Next.js + Express
- **Après** : Deux conteneurs séparés et spécialisés

### 2. Fichiers créés/modifiés

#### Nouveaux fichiers
- `Dockerfile.server` - Image serveur Express + Socket.IO
- `Dockerfile.client` - Image client Next.js standalone
- `docker-compose.yml` - Orchestration des services
- `start-client.sh` - Script démarrage client
- `test-production.sh` - Tests de production local

#### Fichiers modifiés
- `server/src/index.ts` - Suppression de Next.js côté serveur
- `client/next.config.js` - Ajout du mode standalone
- `start.sh` - Amélioration des logs et vérifications
- `coolify.yml` - Configuration multi-services
- `DEPLOYMENT.md` - Guide de déploiement complet
- `README.md` - Documentation mise à jour

### 3. Configuration Coolify

#### Option 1 : Docker Compose (Recommandé)
```yaml
# Utiliser le fichier docker-compose.yml
# Coolify détectera automatiquement les deux services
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

### 4. Variables d'environnement
```bash
NODE_ENV=production
PORT=4000  # ou 3000 selon le service
NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com
```

## 🧪 Tests de validation

### Tests locaux réussis
```bash
# Build serveur ✅
cd server && npm run build

# Build client ✅
cd client && npm run build

# Test production local ✅
./test-production.sh
```

### Logs attendus

#### Serveur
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

#### Client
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

## 🔍 Points de vérification

### 1. Health Checks
- **Serveur** : `curl https://roulette-next.xyz-agency.com/health`
- **Client** : `curl https://roulette-next.xyz-agency.com/`

### 2. Logs de debug
```bash
# Vérifier les conteneurs
docker ps

# Logs en temps réel
docker-compose logs -f

# Logs spécifiques
docker logs roulette-server
docker logs roulette-client
```

### 3. Tests de connectivité
```bash
# Test serveur
curl -f http://localhost:4000/health

# Test client
curl -f http://localhost:3000

# Test WebSocket
wscat -c ws://localhost:4000/socket.io/
```

## 🚨 Résolution des erreurs

### Erreur bash
- ✅ **Corrigé** : Scripts de démarrage explicites avec `#!/bin/bash`
- ✅ **Corrigé** : Installation de bash dans Alpine Linux

### Erreur Next.js
- ✅ **Corrigé** : Mode standalone configuré dans `next.config.js`
- ✅ **Corrigé** : Architecture séparée client/serveur

### Erreur Socket.IO
- ✅ **Corrigé** : CORS configuré pour production
- ✅ **Corrigé** : Variables d'environnement correctes

## 📋 Checklist de déploiement

- [ ] Utiliser `docker-compose.yml` dans Coolify
- [ ] Vérifier les variables d'environnement
- [ ] Tester les health checks
- [ ] Vérifier les logs de démarrage
- [ ] Tester la connectivité WebSocket
- [ ] Valider l'interface utilisateur

## 🎯 Résultat attendu

- **Serveur API** : Port 4000, endpoints `/health`, `/ping`, WebSocket
- **Client Next.js** : Port 3000, interface utilisateur complète
- **Communication** : WebSocket entre client et serveur
- **Monitoring** : Health checks fonctionnels
- **Logs** : Démarrage propre sans erreurs bash

## 📞 Support

En cas de problème persistant :
1. Vérifier les logs des conteneurs
2. Tester les health checks
3. Vérifier la configuration Coolify
4. Consulter `DEPLOYMENT.md` pour plus de détails 