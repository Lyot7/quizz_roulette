# Règles des Cibles - Quiz Roulette Russe

## Vue d'ensemble
Les cibles sont un mécanisme central du jeu qui ajoute une dimension stratégique aux pénalités. Une cible peut être créée via la roulette russe et peut ensuite être visée par d'autres joueurs.

## Création d'une cible

### Mécanisme de création
- Une cible est créée quand un joueur joue à la roulette russe et obtient le résultat "target"
- Seule une cible peut exister à la fois dans une partie
- Si un joueur qui est déjà cible joue à la roulette russe, l'option "target" n'est pas disponible

### Révélation de la cible
- La cible est révélée immédiatement lors du résultat de la roulette russe
- L'icône de cible (🎯) apparaît instantanément sur le joueur devenu cible
- Tous les joueurs voient l'icône de cible en même temps

## Protection de la cible

### Bouclier automatique
- **Condition d'activation** : La cible doit avoir répondu correctement à la question du round en cours
- **Effet** : La cible ne perd aucun point si elle est visée par un autre joueur
- **Durée** : Le bouclier n'est actif que pour le round où la cible a bien répondu
- **Affichage** : L'icône bouclier (🛡️) apparaît sur la cible quand elle a un bouclier actif

### Règles de protection
- Le bouclier ne protège que contre les tirs d'autres joueurs
- Le bouclier n'affecte pas les pénalités directes (perte de points, roulette russe)
- Le bouclier n'est pas cumulatif - il se renouvelle chaque round si la cible répond correctement

## Tir sur la cible

### Conditions pour tirer
1. **Existence d'une cible** : Une cible doit être active dans la partie
2. **Round de protection** : La cible ne peut pas être visée au round où elle est devenue cible
3. **Joueur différent** : Un joueur ne peut pas se tirer dessus lui-même
4. **Mauvaise réponse** : Seuls les joueurs ayant mal répondu peuvent tirer sur la cible
5. **Pas de double tir** : Un joueur ne peut tirer qu'une seule fois par round

### Effets du tir
- **Avec bouclier** : La cible ne perd aucun point, le tireur ne perd rien
- **Sans bouclier** : La cible perd 1 point, le tireur ne perd rien
- **Messages** : Des messages appropriés sont affichés selon la présence du bouclier

### Affichage du bouton de tir
- Le bouton "Tirer sur [nom]" n'apparaît que si toutes les conditions sont remplies
- Le bouton est affiché uniquement pour les joueurs ayant mal répondu
- Le bouton disparaît après utilisation

## Persistance de la cible

### Affichage permanent
- L'icône de cible reste visible sur le joueur tant qu'il est cible
- L'icône apparaît dans tous les écrans : liste des joueurs, résultats de round, etc.
- L'icône disparaît seulement si la cible est éliminée ou si une nouvelle cible est créée

### Changement de cible
- Si un nouveau joueur devient cible, l'ancienne cible perd son statut
- L'icône de cible se déplace automatiquement vers le nouveau joueur
- Les règles de protection s'appliquent au nouveau joueur

## Messages et feedback

### Messages pour le tireur
- **Avec bouclier** : "Tu as tiré sur la cible, mais elle avait un bouclier !"
- **Sans bouclier** : "Tu as tiré sur la cible."

### Messages pour la cible
- **Avec bouclier** : "Tu as été visé mais ton bouclier t'a protégé !"
- **Sans bouclier** : "Tu as été visé par un autre joueur !"

### Messages de création
- "Tu deviens la cible !" (résultat de la roulette russe)

## Implémentation technique

### Côté serveur
- Gestion des états de cible dans `gameController.ts`
- Vérification des conditions de tir
- Application des effets de bouclier
- Synchronisation des états entre joueurs

### Côté client
- Affichage conditionnel des boutons de tir
- Gestion des icônes de cible et de bouclier
- Messages de feedback utilisateur
- Animation des résultats

### Types TypeScript
- `Player.isTarget` : Statut de cible
- `Player.hasShield` : Présence d'un bouclier
- `PlayerRoundResult.hasShield` : Bouclier dans les résultats
- `PlayerRoundResult.shotTargetThisRound` : Tir effectué ce round

## Tests
- Tests E2E pour vérifier la création de cible
- Tests pour les mécanismes de bouclier
- Tests pour les conditions de tir
- Tests pour la persistance de l'affichage

## Cas d'usage typiques

### Scénario 1 : Cible avec bouclier
1. Joueur A devient cible via roulette russe
2. Joueur A répond correctement à la question suivante
3. Joueur B répond mal et tire sur la cible
4. Résultat : Aucun point perdu (bouclier actif)

### Scénario 2 : Cible sans bouclier
1. Joueur A devient cible via roulette russe
2. Joueur A répond mal à la question suivante
3. Joueur B répond mal et tire sur la cible
4. Résultat : A perd 1 point, B ne perd rien

### Scénario 3 : Changement de cible
1. Joueur A est cible
2. Joueur B joue à la roulette russe et devient cible
3. Résultat : A n'est plus cible, B est maintenant cible 