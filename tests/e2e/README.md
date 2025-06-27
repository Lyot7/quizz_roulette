# Tests E2E - Quiz Roulette Russe

## 🎯 Vue d'ensemble

Ce dossier contient les tests end-to-end (E2E) pour l'application Quiz Roulette Russe, utilisant Playwright pour tester les fonctionnalités complètes du jeu.

## 📁 Structure

```
tests/e2e/
├── README.md              # Ce fichier
├── setup.ts              # Configuration commune des tests
├── game-mechanics.spec.ts # Tests des mécaniques de jeu principales
└── playwright.config.ts   # Configuration Playwright
```

## 🚀 Configuration

### Configuration unifiée
- **Un seul fichier de configuration** : `playwright.config.ts`
- **Démarrage automatique** : Les serveurs client et serveur démarrent automatiquement
- **URL locale** : http://localhost:3000 (client) et http://localhost:4000 (serveur)

## 🧪 Tests disponibles

### Tests de mécaniques de jeu (`game-mechanics.spec.ts`)

#### Test 1: Flux de jeu complet avec mécaniques de cible
- ✅ **Création de room** : Création et rejoindre une room
- ✅ **Démarrage de partie** : Démarrer le jeu avec plusieurs joueurs
- ✅ **Réponses aux questions** : Bonnes et mauvaises réponses
- ✅ **Création de cible** : Test de la roulette russe et création de cible
- ✅ **Affichage de cible** : Vérification de l'icône de cible persistante
- ✅ **Tir sur cible** : Test du bouton de tir et des mécaniques
- ✅ **Persistance de cible** : Vérification que la cible reste visible entre les rounds

#### Test 2: Mécaniques de bouclier de cible
- ✅ **Création de cible** : Créer une cible via la roulette
- ✅ **Bouclier de cible** : Cible qui répond correctement obtient un bouclier
- ✅ **Protection par bouclier** : Vérification que le bouclier protège la cible
- ✅ **Messages de bouclier** : Test des messages appropriés

## 🐛 Débogage

### Mode UI (Recommandé)
```bash
npm run test:e2e:ui
```
Ouvre l'interface Playwright pour exécuter les tests visuellement.

### Mode Debug
```bash
npm run test:e2e:debug
```
Lance les tests en mode debug avec pause automatique.

### Logs détaillés
Les tests incluent des logs détaillés pour identifier les problèmes :
- `[Test]` : Logs des tests
- `[Target]` : Logs de la logique des cibles côté serveur
- `[Target UI]` : Logs de l'interface des cibles côté client

## 🔄 Workflow de développement

### Tests
```bash
# Lancer les tests avec interface UI (recommandé)
npm run test:e2e:ui

# Exécution normale
npm run test:e2e

# Mode debug
npm run test:e2e:debug

# Exécuter des tests spécifiques
# - Cliquer sur un test individuel dans l'interface UI
# - Utiliser le mode debug pour tester étape par étape
```

## 📋 Scripts disponibles

```bash
# Tests
npm run test:e2e              # Exécution normale
npm run test:e2e:ui           # Interface UI (recommandé)
npm run test:e2e:debug        # Mode debug

# Installation des navigateurs
npm run test:install          # Installer les navigateurs Playwright
```

## 🎯 Fonctionnalités testées

### Mécaniques de base
- ✅ Création et rejoindre des rooms
- ✅ Démarrage de partie
- ✅ Réponses aux questions
- ✅ Gestion des points
- ✅ Élimination des joueurs

### Mécaniques de cible
- ✅ Création de cible via roulette russe
- ✅ Affichage persistant de l'icône de cible
- ✅ Bouton de tir sur cible
- ✅ Bouclier de cible (réponse correcte)
- ✅ Protection par bouclier
- ✅ Messages appropriés

### Interface utilisateur
- ✅ Navigation entre les pages
- ✅ Affichage des éléments d'interface
- ✅ États de chargement et d'erreur
- ✅ Synchronisation temps réel

## 🔧 Configuration technique

### Navigateurs supportés
- Chromium (par défaut)
- Firefox
- WebKit (Safari)

### Timeouts
- **Navigation** : 15 secondes
- **Éléments** : 10 secondes
- **Assertions** : 15 secondes

### Serveurs
- **Client** : http://localhost:3000 (démarre automatiquement)
- **Serveur** : http://localhost:4000 (démarre automatiquement)

## 📝 Bonnes pratiques

### Sélecteurs
- Utiliser `data-testid` comme sélecteur principal
- Éviter les sélecteurs basés sur le texte ou la structure DOM
- Exemple : `[data-testid="player-score"]` au lieu de `.player .score`

### Assertions
- Vérifier l'état avant et après chaque action
- Utiliser des assertions spécifiques
- Vérifier les états de chargement et d'erreur

### Gestion des erreurs
- Utiliser des timeouts appropriés
- Gérer les cas où les éléments ne sont pas trouvés
- Nettoyer les ressources après les tests

## 🚨 Dépannage

### Problèmes courants

#### Tests qui échouent aléatoirement
- Augmenter les timeouts
- Ajouter des attentes explicites
- Vérifier la stabilité du serveur

#### Éléments non trouvés
- Vérifier les sélecteurs `data-testid`
- S'assurer que l'élément est visible
- Attendre que l'élément soit dans le DOM

#### Problèmes de synchronisation
- Utiliser `waitForSelector` au lieu de `isVisible`
- Attendre les événements WebSocket
- Vérifier la synchronisation entre joueurs

### Logs utiles
```bash
# Logs détaillés
DEBUG=pw:api npm run test:e2e

# Logs de navigation
DEBUG=pw:api,pw:browser npm run test:e2e
``` 