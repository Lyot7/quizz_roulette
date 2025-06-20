# Guide de Déploiement - Roulette Russe Quiz

## Configuration Coolify

### Commandes Docker (à copier exactement)

**Build Command:**
```bash
docker build -t roulette-russe .
```

**Start Command:**
```bash
docker run -p 4000:4000 roulette-russe
```

### Configuration Coolify

1. **Repository**: Votre repo Git
2. **Branch**: `main` (ou votre branche de production)
3. **Port**: `4000`
4. **Environment**: `production`
5. **Health Check**: `GET /health`

### Variables d'environnement

**Aucune variable d'environnement n'est nécessaire** - tout est configuré en dur dans le code.

## Architecture de Production

### Structure Docker
```
/app/
├── client/
│   ├── .next/          # Build Next.js
│   ├── public/         # Fichiers statiques
│   └── *.config.js     # Configurations
├── server/
│   └── dist/           # Serveur compilé
├── types/              # Types TypeScript partagés
└── package.json        # Dépendances
```

### Ports et Services
- **Port 4000**: Serveur Express + Socket.IO + Next.js
- **WebSocket**: `ws://domain.com/socket.io/`
- **Health Check**: `GET /health`

## Tests Locaux

### Vérifier la configuration
```bash
npm run build:test        # Test du build
npm run production:test   # Test de la config production
```

### Tester Docker (si installé)
```bash
docker build -t roulette-russe .
docker run -p 4000:4000 roulette-russe
```

## Dépannage

### Problèmes courants

1. **"Build: not found" / "Start: not found"**
   - ❌ Utiliser: `Build: docker build -t roulette-russe .`
   - ✅ Utiliser: `docker build -t roulette-russe .`

2. **Fichiers Next.js non trouvés**
   - Vérifier que le build Next.js a réussi
   - Vérifier les chemins dans `server/src/index.ts`

3. **WebSocket ne fonctionne pas**
   - Vérifier que le port 4000 est exposé
   - Vérifier la configuration CORS

### Logs utiles
- **Health Check**: `GET /health`
- **Logs serveur**: Dans les logs Coolify
- **Erreurs build**: Dans les logs de build Docker

## Sécurité

- **CSP**: Configuré pour permettre WebSocket
- **CORS**: Configuré pour production
- **Headers**: Sécurité renforcée
- **HTTPS**: Géré par Coolify

## Performance

- **Next.js**: Build optimisé en production
- **Docker**: Multi-stage build pour réduire la taille
- **WebSocket**: Configuration optimisée
- **Static files**: Servis directement par Express 