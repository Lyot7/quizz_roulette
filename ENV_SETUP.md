# Configuration des Variables d'Environnement

Ce guide explique comment configurer les variables d'environnement pour le projet Roulette Russe Quiz.

## Structure du Projet

Le projet est divisé en deux parties principales :
- **Client** (Next.js) : Interface utilisateur
- **Server** (Node.js + Socket.IO) : Backend et logique de jeu

## Configuration du Client

### Fichier `.env.local` (développement)

Créez un fichier `.env.local` dans le dossier `client/` :

```bash
# Configuration du serveur Socket.IO
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000

# Configuration de l'application
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Configuration Next.js
NODE_ENV=development
```

### Variables d'environnement disponibles

| Variable | Description | Défaut | Requis |
|----------|-------------|--------|--------|
| `NEXT_PUBLIC_SOCKET_URL` | URL du serveur Socket.IO | `http://localhost:4000` | ✅ |
| `NEXT_PUBLIC_APP_URL` | URL de l'application | `http://localhost:3000` | ❌ |
| `NODE_ENV` | Environnement d'exécution | `development` | ❌ |

## Configuration du Serveur

### Fichier `.env` (développement)

Créez un fichier `.env` dans le dossier `server/` :

```bash
# Configuration du serveur
NODE_ENV=development

# Configuration du serveur Socket.IO
PORT=4000
HOSTNAME=localhost

# Configuration des logs
LOG_LEVEL=debug
```

### Variables d'environnement disponibles

| Variable | Description | Défaut | Requis |
|----------|-------------|--------|--------|
| `PORT` | Port du serveur | `4000` | ❌ |
| `HOSTNAME` | Hostname du serveur | `localhost` | ❌ |
| `NODE_ENV` | Environnement d'exécution | `development` | ❌ |
| `LOG_LEVEL` | Niveau de log | `debug` | ❌ |

## Configuration de Production

### Variables d'environnement de production

Pour la production, vous devez configurer les variables suivantes :

#### Client (Next.js)
```bash
NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com
NEXT_PUBLIC_APP_URL=https://roulette-next.xyz-agency.com
NODE_ENV=production
```

#### Serveur (Node.js)
```bash
NODE_ENV=production
PORT=4000
HOSTNAME=0.0.0.0
LOG_LEVEL=info
```

## Démarrage Rapide

### 1. Configuration du développement

```bash
# Copier les fichiers d'exemple
cp client/env.example client/.env.local
cp server/env.example server/.env

# Installer les dépendances
npm install
cd client && npm install
cd ../server && npm install

# Démarrer le serveur
cd ../server && npm run dev

# Démarrer le client (dans un autre terminal)
cd client && npm run dev
```

### 2. Vérification de la configuration

Le client sera accessible sur : http://localhost:3000
Le serveur sera accessible sur : http://localhost:4000

## Dépannage

### Erreurs courantes

1. **"Missing required environment variable"**
   - Vérifiez que le fichier `.env.local` existe dans le dossier `client/`
   - Vérifiez que `NEXT_PUBLIC_SOCKET_URL` est défini

2. **"Connection refused"**
   - Vérifiez que le serveur est démarré sur le bon port
   - Vérifiez que `NEXT_PUBLIC_SOCKET_URL` pointe vers la bonne URL

3. **"Socket connection failed"**
   - Vérifiez que le serveur Socket.IO est accessible
   - Vérifiez les logs du serveur pour plus de détails

### Logs de débogage

Pour activer les logs de débogage :

```bash
# Client
DEBUG=* npm run dev

# Serveur
LOG_LEVEL=debug npm run dev
```

## Sécurité

⚠️ **Important** : Ne jamais commiter les fichiers `.env` dans Git !

Les fichiers suivants sont déjà dans `.gitignore` :
- `.env*`
- `.env.local`
- `.env.production`

Utilisez toujours les fichiers `.env.example` comme modèles. 