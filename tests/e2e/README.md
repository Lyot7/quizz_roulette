# Tests E2E - Quiz Roulette Russe

## 📋 Vue d'ensemble

Ce dossier contient les tests end-to-end (E2E) pour l'application Quiz Roulette Russe, organisés par environnement.

## 🏗️ Structure des tests

```
tests/e2e/
├── README.md                    # Ce fichier
├── dev/                         # Tests de développement
│   ├── README.md               # Documentation dev
│   ├── dev-server.test.ts      # Tests serveur dev
│   ├── target-logic.spec.ts    # Tests logique des cibles
│   └── simple-test.spec.ts     # Tests interface simple
├── prod/                        # Tests de production
│   ├── README.md               # Documentation prod
│   └── prod-server.test.ts     # Tests serveur prod
├── local-server.test.ts        # Tests de base (dev + prod)
└── setup.ts                    # Configuration commune
```

## 🚀 Scripts disponibles

### Tests de développement (port 3000 + 4000)
```bash
# Tests avec interface UI (Recommandé)
npm run test:e2e:dev:ui

# Tests avec navigateur visible
npm run test:e2e:dev:headed

# Tests en mode debug
npm run test:e2e:dev:debug

# Tests en arrière-plan
npm run test:e2e:dev
```

### Tests de production (URL de production)
```bash
# Tests avec interface UI (Recommandé)
npm run test:e2e:prod:ui

# Tests avec navigateur visible
npm run test:e2e:prod:headed

# Tests en mode debug
npm run test:e2e:prod:debug

# Tests en arrière-plan
npm run test:e2e:prod
```

### Tests généraux (tous les tests)
```bash
# Tous les tests E2E
npm run test:e2e

# Tests avec interface UI
npm run test:e2e:ui

# Tests avec navigateur visible
npm run test:e2e:headed

# Tests en mode debug
npm run test:e2e:debug
```

## 🔧 Configuration

### Variables d'environnement

- `PROD_URL`: URL de production (défaut: `https://roulette-next.xyz-agency.com`)
- `PROD_PORT`: Port de production (défaut: `443`)

### Configuration Playwright

- **Développement** : `playwright.dev.config.ts`
  - Démarre automatiquement les serveurs client (3000) et serveur (4000)
  - Tests dans `tests/e2e/dev/`

- **Production** : `playwright.prod.config.ts`
  - Utilise l'URL de production configurée
  - Tests dans `tests/e2e/prod/`

## 🧪 Types de tests

### Tests de développement (`dev/`)
- ✅ **Serveur backend** : routes `/health`, `/ping`, `/`
- ✅ **Client frontend** : pages principales, favicon
- ✅ **Connexion WebSocket** : tests de communication temps réel
- ✅ **Logique des cibles** : création, bouclier, tir
- ✅ **Interface utilisateur** : navigation, interactions

### Tests de production (`prod/`)
- ✅ **Serveur de production** : routes API
- ✅ **Pages principales** : accessibilité
- ✅ **Assets statiques** : manifest, icônes PWA
- ✅ **Page hors-ligne** : fonctionnalité offline
- ✅ **WebSocket production** : communication temps réel

## 🐛 Débogage

### Mode UI (Recommandé)
```bash
# Développement
npm run test:e2e:dev:ui

# Production
npm run test:e2e:prod:ui
```
Ouvre l'interface Playwright pour exécuter les tests visuellement.

### Mode Debug
```bash
# Développement
npm run test:e2e:dev:debug

# Production
npm run test:e2e:prod:debug
```
Lance les tests en mode debug avec pause automatique.

### Logs détaillés
Les tests incluent des logs détaillés pour identifier les problèmes :
- `[Test]` : Logs des tests
- `[Target]` : Logs de la logique des cibles côté serveur
- `[Target UI]` : Logs de l'interface des cibles côté client

## 🔄 Workflow de développement

### 1. Tests de développement
```bash
# Démarrer les serveurs (optionnel)
npm run dev

# Lancer les tests avec interface UI
npm run test:e2e:dev:ui

# Exécuter des tests spécifiques
# - Cliquer sur un test individuel dans l'interface UI
# - Utiliser le mode debug pour tester étape par étape
```

### 2. Tests de production
```bash
# Vérifier que l'application est déployée
# Lancer les tests avec interface UI
npm run test:e2e:prod:ui

# Personnaliser l'URL si nécessaire
PROD_URL=https://votre-url.com npm run test:e2e:prod:ui
```

## 🚨 Bonnes pratiques

- ✅ Utiliser `data-testid` pour les sélecteurs
- ✅ Éviter les sélecteurs basés sur le texte
- ✅ Ajouter des timeouts appropriés
- ✅ Nettoyer les ressources après les tests
- ✅ Utiliser des logs pour le debugging
- ✅ Tester sur dev ET prod si applicable

## 📝 Ajout de nouveaux tests

### Pour le développement
1. Créer un nouveau fichier `.spec.ts` ou `.test.ts` dans `tests/e2e/dev/`
2. Utiliser les sélecteurs `data-testid`
3. Ajouter des logs pour le debugging
4. Tester avec l'interface UI

### Pour la production
1. Créer un nouveau fichier `.spec.ts` ou `.test.ts` dans `tests/e2e/prod/`
2. Utiliser l'URL de production configurée
3. Tester les fonctionnalités spécifiques à la production
4. Vérifier la compatibilité avec l'infrastructure

## 📚 Documentation détaillée

- [Tests de développement](dev/README.md) - Documentation complète pour les tests dev
- [Tests de production](prod/README.md) - Documentation complète pour les tests prod 