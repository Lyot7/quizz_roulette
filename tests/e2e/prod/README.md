# Tests E2E - Environnement Production

## 📋 Vue d'ensemble

Ce dossier contient tous les tests end-to-end spécifiques à l'environnement de production.

## 🏗️ Structure

```
tests/e2e/prod/
├── README.md                    # Ce fichier
└── prod-server.test.ts         # Tests du serveur de production
```

## 🚀 Scripts disponibles

### Tests avec interface UI (Recommandé)
```bash
npm run test:e2e:prod:ui
```

### Tests avec navigateur visible
```bash
npm run test:e2e:prod:headed
```

### Tests en mode debug
```bash
npm run test:e2e:prod:debug
```

### Tests en arrière-plan
```bash
npm run test:e2e:prod
```

## 🔧 Configuration

- **URL de production** : `https://roulette-next.xyz-agency.com` (par défaut)
- **Variable d'environnement** : `PROD_URL` pour personnaliser l'URL
- **Configuration** : `playwright.prod.config.ts`
- **Pas de serveurs locaux** : Tests contre l'URL de production

## 🧪 Types de tests

### `prod-server.test.ts`
- ✅ Serveur de production : routes API
- ✅ Pages principales accessibles
- ✅ Assets statiques (manifest, icônes PWA)
- ✅ Page hors-ligne
- ✅ Connexion WebSocket de production
- ✅ Navigation entre pages

## 🐛 Débogage

### Mode UI (Recommandé)
```bash
npm run test:e2e:prod:ui
```
Ouvre l'interface Playwright pour exécuter les tests visuellement.

### Mode Debug
```bash
npm run test:e2e:prod:debug
```
Lance les tests en mode debug avec pause automatique.

### Personnalisation de l'URL
```bash
PROD_URL=https://votre-url.com npm run test:e2e:prod:ui
```

## 🔄 Workflow de production

1. **Vérifier que l'application est déployée** :
   - L'URL de production doit être accessible
   - Les serveurs doivent être opérationnels

2. **Lancer les tests avec interface UI** :
   ```bash
   npm run test:e2e:prod:ui
   ```

3. **Exécuter des tests spécifiques** :
   - Cliquer sur un test individuel dans l'interface UI
   - Utiliser le mode debug pour tester étape par étape

## 🚨 Bonnes pratiques

- ✅ Vérifier l'accessibilité de l'URL de production avant les tests
- ✅ Utiliser des timeouts plus longs pour la production
- ✅ Tester les assets statiques et PWA
- ✅ Vérifier la page hors-ligne
- ✅ Tester la connexion WebSocket en production

## 📝 Ajout de nouveaux tests

1. Créer un nouveau fichier `.spec.ts` ou `.test.ts` dans ce dossier
2. Utiliser l'URL de production configurée
3. Tester les fonctionnalités spécifiques à la production
4. Vérifier la compatibilité avec l'infrastructure de production

## 🔧 Variables d'environnement

- `PROD_URL` : URL de production (défaut: `https://roulette-next.xyz-agency.com`)
- `PROD_PORT` : Port de production (défaut: `443`)

## ⚠️ Notes importantes

- Les tests de production nécessitent que l'application soit déployée
- Les tests peuvent être plus lents en raison de la latence réseau
- Certains tests peuvent échouer si l'infrastructure de production n'est pas disponible
- Toujours vérifier l'état de l'application avant de lancer les tests 