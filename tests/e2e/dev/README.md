# Tests E2E - Environnement Développement

## 📋 Vue d'ensemble

Ce dossier contient tous les tests end-to-end spécifiques à l'environnement de développement.

## 🏗️ Structure

```
tests/e2e/dev/
├── README.md                    # Ce fichier
├── dev-server.test.ts          # Tests du serveur de développement
├── target-logic.spec.ts        # Tests de la logique des cibles
└── simple-test.spec.ts         # Tests simples de l'interface
```

## 🚀 Scripts disponibles

### Tests avec interface UI (Recommandé)
```bash
npm run test:e2e:dev:ui
```

### Tests avec navigateur visible
```bash
npm run test:e2e:dev:headed
```

### Tests en mode debug
```bash
npm run test:e2e:dev:debug
```

### Tests en arrière-plan
```bash
npm run test:e2e:dev
```

## 🔧 Configuration

- **Client** : `http://localhost:3000`
- **Serveur** : `http://localhost:4000`
- **Démarrage automatique** : Les serveurs sont démarrés automatiquement par Playwright
- **Configuration** : `playwright.dev.config.ts`

## 🧪 Types de tests

### `dev-server.test.ts`
- ✅ Serveur backend (port 4000) : routes `/health`, `/ping`, `/`
- ✅ Client frontend (port 3000) : pages principales, favicon
- ✅ Connexion WebSocket fonctionnelle
- ✅ Navigation entre pages

### `target-logic.spec.ts`
- ✅ Création de cibles via roulette russe
- ✅ Mécanismes de bouclier
- ✅ Tir sur les cibles
- ✅ Persistance des états
- ✅ Tests multijoueurs

### `simple-test.spec.ts`
- ✅ Navigation entre pages
- ✅ Éléments UI visibles
- ✅ Interactions utilisateur
- ✅ Création et rejoindre des rooms

## 🐛 Débogage

### Mode UI (Recommandé)
```bash
npm run test:e2e:dev:ui
```
Ouvre l'interface Playwright pour exécuter les tests visuellement.

### Mode Debug
```bash
npm run test:e2e:dev:debug
```
Lance les tests en mode debug avec pause automatique.

### Logs détaillés
Les tests incluent des logs détaillés :
- `[Test]` : Logs des tests
- `[Target]` : Logs de la logique des cibles côté serveur
- `[Target UI]` : Logs de l'interface des cibles côté client

## 🔄 Workflow de développement

1. **Démarrer les serveurs manuellement** (optionnel) :
   ```bash
   npm run dev
   ```

2. **Lancer les tests avec interface UI** :
   ```bash
   npm run test:e2e:dev:ui
   ```

3. **Exécuter des tests spécifiques** :
   - Cliquer sur un test individuel dans l'interface UI
   - Utiliser le mode debug pour tester étape par étape

## 🚨 Bonnes pratiques

- ✅ Utiliser `data-testid` pour les sélecteurs
- ✅ Éviter les sélecteurs basés sur le texte
- ✅ Ajouter des timeouts appropriés
- ✅ Nettoyer les ressources après les tests
- ✅ Utiliser des logs pour le debugging

## 📝 Ajout de nouveaux tests

1. Créer un nouveau fichier `.spec.ts` ou `.test.ts` dans ce dossier
2. Importer les utilitaires nécessaires
3. Utiliser les sélecteurs `data-testid`
4. Ajouter des logs pour le debugging
5. Tester avec l'interface UI avant de valider 