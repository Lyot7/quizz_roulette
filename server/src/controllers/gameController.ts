import { Server, Socket } from 'socket.io';
import { RoomService } from '../services/roomService';
import type { Player, PlayerRoundResult, Question, RoomSummary } from '../../../types';
import questions from '../data/questions.json';
import { shuffle } from '../utils/shuffle';

export function registerGameHandlers(io: Server, roomService: RoomService) {
  // Fonction pour émettre la liste des rooms disponibles à tous les clients
  const emitAvailableRoomsUpdate = () => {
    const openRooms = roomService.listOpenRooms();
    
    const availableRooms: RoomSummary[] = openRooms
      .map((room: any) => ({
        id: room.id,
        players: room.players.length,
        maxPlayers: room.maxPlayers,
        status: room.started ? 'playing' : 'waiting'
      }));
    
    io.emit('available_rooms_update', availableRooms);
  };

  io.on('connection', (socket: Socket) => {
    socket.on('create_room', (player: Partial<Player>, callback: (roomId: string) => void) => {
      const room = roomService.createRoom(socket.id);
      // Ajoute le joueur créateur à la room
      const newPlayer: Player = {
        id: socket.id,
        name: player.name || 'Joueur',
        photoUrl: player.photoUrl,
        points: 7,
        status: 'active',
        isTarget: false,
      };
      roomService.addPlayerToRoom(room.id, newPlayer);
      // Initialisation des stats pour chaque joueur
      room.playerStats = room.playerStats || {};
      room.playerStats[newPlayer.id] = {
        correctAnswers: 0,
        totalAnswers: 0,
        averageTimeToAnswer: 0,
        totalPoints: 7,
        targetedCount: 0,
        survivedTargets: 0,
      };
      io.to(room.id).emit('players_update', {
        players: room.players,
        masterId: room.masterId,
        started: room.started,
        id: room.id,
        hasShield: !!(newPlayer as any)._hasShield
      });
      socket.join(room.id);
      callback(room.id);
      // Notifier tous les clients de la nouvelle liste de rooms
      emitAvailableRoomsUpdate();
    });

    socket.on('get_available_rooms', (callback: (rooms: RoomSummary[]) => void) => {
      const openRooms = roomService.listOpenRooms();
      
      const availableRooms: RoomSummary[] = openRooms
        .map((room: any) => ({
          id: room.id,
          players: room.players.length,
          maxPlayers: room.maxPlayers,
          status: room.started ? 'playing' : 'waiting'
        }));
      
      callback(availableRooms);
    });

    socket.on('get_players', (roomId: string) => {
      const room = roomService.getRoom(roomId);
      if (room) {
        socket.emit('players_update', {
          players: room.players.map((p: Player) => ({
            ...p,
            targetRound: (p as any)._targetRound,
            hasShield: !!(p as any)._hasShield
          })),
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      }
    });

    socket.on('join_room', (roomId: string, player: Partial<Player>, callback: (success: boolean) => void) => {
      const room = roomService.getRoom(roomId);
      if (!room) {
        callback(false);
        return;
      }
      // Vérifie si le joueur existe déjà (par id)
      if (room.players.some((p: Player) => p.id === socket.id)) {
        callback(true);
        return;
      }
      const newPlayer: Player = {
        id: socket.id,
        name: player.name || 'Joueur',
        photoUrl: player.photoUrl,
        points: 7,
        status: 'active',
        isTarget: false,
      };
      roomService.addPlayerToRoom(roomId, newPlayer);
      socket.join(roomId);
      // Initialisation des stats pour chaque joueur
      room.playerStats = room.playerStats || {};
      room.playerStats[newPlayer.id] = {
        correctAnswers: 0,
        totalAnswers: 0,
        averageTimeToAnswer: 0,
        totalPoints: 7,
        targetedCount: 0,
        survivedTargets: 0,
      };
      io.to(roomId).emit('players_update', {
        players: room.players.map((p: Player) => ({
          ...p,
          targetRound: (p as any)._targetRound,
          hasShield: !!(p as any)._hasShield
        })),
        masterId: room.masterId,
        started: room.started,
        id: room.id,
      });
      callback(true);
      emitAvailableRoomsUpdate();
    });

    socket.on('start_game', (roomId: string) => {
      const room = roomService.getRoom(roomId);
      if (!room) {
        return;
      }
      room.started = true;
      room.currentQuestionIndex = 0;
      // Mélange les questions et réponses côté serveur pour tous
      const typedQuestions: Question[] = questions as Question[];
      const shuffledQuestions = shuffle(typedQuestions).map(q => ({
        ...q,
        answers: shuffle(q.answers)
      }));
      (room as any).questions = shuffledQuestions;
      emitQuestion(room, room.currentQuestionIndex);
      emitAvailableRoomsUpdate();
    });

    // Au début de chaque question, stocke la liste des joueurs actifs
    function emitQuestion(room: any, questionIndex: number) {
      const questions = (room as any).questions as Question[];
      (room as any).activePlayersAtRoundStart = room.players.filter((p: Player) => p.status === 'active').map((p: Player) => p.id);
      room.answersGiven = []; // Réinitialiser answersGiven au début de chaque question
      
      // Envoyer la question uniquement aux joueurs actifs
      const activePlayers = room.players.filter((p: Player) => p.status === 'active');
      activePlayers.forEach((player: Player) => {
        io.to(player.id).emit('question', {
          question: questions[questionIndex],
          index: questionIndex,
          total: questions.length
        });
      });
      
      // Envoyer un message aux joueurs éliminés pour qu'ils sachent qu'une nouvelle question a commencé
      const eliminatedPlayers = room.players.filter((p: Player) => p.status === 'eliminated');
      if (eliminatedPlayers.length > 0) {
        eliminatedPlayers.forEach((player: Player) => {
          io.to(player.id).emit('question_skipped', {
            index: questionIndex,
            total: questions.length,
            message: 'Vous êtes éliminé. Vous pouvez observer les résultats des autres joueurs.'
          });
        });
      }
    }

    /**
     * Retire un joueur de la liste des joueurs actifs pour la question en cours
     * et le marque comme ayant "passé" la question
     */
    function removePlayerFromActiveQuestion(room: any, playerId: string) {
      if ((room as any).activePlayersAtRoundStart) {
        // Retirer le joueur de la liste des joueurs actifs
        (room as any).activePlayersAtRoundStart = (room as any).activePlayersAtRoundStart.filter((id: string) => id !== playerId);
        
        // Si le joueur n'a pas encore répondu, l'ajouter à answersGiven pour qu'il soit considéré comme ayant "passé"
        if (room.answersGiven && !room.answersGiven.includes(playerId)) {
          room.answersGiven.push(playerId);
        }
      }
    }

    /**
     * Handler pour la réponse à une question
     * - Empêche les doubles réponses
     * - Si mauvaise réponse, demande le choix roulette
     * - Passe à la question suivante quand tous ont répondu
     */
    socket.on('answer_question', (roomId: string, answerIndexes: number[], callback: (result: { correct: boolean; points: number; nextQuestion?: any; eliminated?: boolean; rouletteChoiceNeeded?: boolean; error?: string; }) => void) => {
      const room = roomService.getRoom(roomId);
      if (!room) return;
      const player = room.players.find((p: Player) => p.id === socket.id);
      if (!player || player.status !== 'active') return;
      if (!room.answersGiven) room.answersGiven = [];
      
      // MESURE ANTI-TRICHE 1: Rate limiting - empêche les réponses trop rapides (< 1 seconde)
      const now = Date.now();
      if (!(room as any).lastAnswerTime) (room as any).lastAnswerTime = {};
      if (!(room as any).lastAnswerTime[player.id]) (room as any).lastAnswerTime[player.id] = 0;
      
      const timeSinceLastAnswer = now - (room as any).lastAnswerTime[player.id];
      if (timeSinceLastAnswer < 1000) {
        callback({ correct: false, points: player.points, error: 'Réponse trop rapide. Attendez un peu.' });
        return;
      }
      (room as any).lastAnswerTime[player.id] = now;
      
      // MESURE ANTI-TRICHE 2: Validation des réponses - empêche les réponses invalides
      if (!Array.isArray(answerIndexes)) {
        callback({ correct: false, points: player.points, error: 'Format de réponse invalide.' });
        return;
      }
      
      // MESURE ANTI-TRICHE 3: Empêche plusieurs réponses à la même question
      if (room.answersGiven.includes(player.id)) {
        callback({ correct: false, points: player.points, error: 'Déjà répondu à cette question.' });
        return;
      }
      
      const questions = (room as any).questions as Question[];
      const currentIndex = room.currentQuestionIndex || 0;
      if (!questions || currentIndex >= questions.length) {
        callback({ correct: false, points: player.points, error: 'Partie terminée.' });
        return;
      }
      const currentQuestion = questions[currentIndex];
      if (!currentQuestion) {
        callback({ correct: false, points: player.points, error: 'Question non trouvée.' });
        return;
      }
      
      // MESURE ANTI-TRICHE 4: Validation des indices de réponse
      const answerIndexesAsNumbers = answerIndexes.map(idx => parseInt(idx.toString(), 10));
      const maxValidIndex = currentQuestion.answers.length - 1;
      
      if (answerIndexesAsNumbers.some(idx => isNaN(idx) || idx < 0 || idx > maxValidIndex)) {
        callback({ correct: false, points: player.points, error: 'Indices de réponse invalides.' });
        return;
      }
      
      // MESURE ANTI-TRICHE 5: Détection de réponses suspectes (toutes les réponses cochées)
      if (answerIndexesAsNumbers.length === currentQuestion.answers.length) {
        // On ne bloque pas mais on log pour surveillance
      }
      
      // Vérifie la réponse
      const correctIndexes = currentQuestion.answers.map((a, i) => a.correct ? i : -1).filter(i => i !== -1);
      const isCorrect = correctIndexes.length === answerIndexesAsNumbers.length && correctIndexes.every(idx => answerIndexesAsNumbers.includes(idx));
      const pointsBefore = player.points;
      if (typeof (player as any)['_pointsBefore'] !== 'number') (player as any)['_pointsBefore'] = player.points;
      (player as any)._lastCorrect = isCorrect;
      
      // Si le joueur est une cible et qu'il a bien répondu, il obtient un bouclier
      if (player.isTarget && isCorrect) {
        (player as any)._hasShield = true;
      }
      // Si le joueur est une cible et qu'il a mal répondu, il perd son bouclier
      if (player.isTarget && !isCorrect) {
        (player as any)._hasShield = false;
      }
      
      // MAJ stats : bonne/mauvaise réponse
      if (room.playerStats && room.playerStats[player.id]) {
        if (isCorrect) {
          room.playerStats[player.id]!.correctAnswers++;
          room.playerStats[player.id]!.totalAnswers++;
        } else {
          room.playerStats[player.id]!.totalAnswers++;
        }
      }
      
      if (isCorrect) {
        player.points += 1;
      } else {
        // Demander au joueur s'il veut perdre 1 point ou jouer à la roulette russe
        callback({ correct: false, points: player.points, rouletteChoiceNeeded: true });
        return;
      }
      
      // Ajoute l'ID du joueur à answersGiven
      room.answersGiven.push(player.id);
      
      // Vérifie élimination (ne plus envoyer game_over ici)
      checkElimination(player, room, io, roomId, callback, isCorrect, undefined, true);
      
      // Si tous les joueurs actifs ont répondu, ENVOIE LES RESULTATS DE ROUND
      // NE PAS recalculer activePlayersAtRoundStart ici, utiliser celui initialisé au début de la question
      room.answersGiven = room.answersGiven || [];
      if ((room.answersGiven as string[]).length >= (room as any).activePlayersAtRoundStart.length) {
        // Construction des résultats de round - seulement les joueurs actifs et éliminés du round actuel
        const playersToInclude = room.players.filter((p: Player) => 
          p.status === 'active' || 
          (p.status === 'eliminated' && (p as any)._eliminatedThisRound)
        );
        
        const results: PlayerRoundResult[] = playersToInclude.map((p: Player) => {
          const result = {
            id: p.id,
            name: p.name,
            photoUrl: p.photoUrl,
            pointsBefore: typeof (p as any)['_pointsBefore'] === 'number' ? (p as any)['_pointsBefore'] : p.points, // fallback
            pointsAfter: p.points,
            correct: !!(p as any)._lastCorrect,
            eliminated: p.status === 'eliminated',
            rouletteResult: (p as any)['_rouletteResult'],
            isTarget: p.isTarget,
            targetRound: (p as any)._targetRound,
            stats: room.playerStats ? room.playerStats[p.id] : undefined,
            shotTargetThisRound: !!(p as any)._shotTargetThisRound,
            hasShield: !!(p as any)._hasShield, // Bouclier si le flag _hasShield est défini
          };
          
          // Log pour déboguer le bouclier
          if (p.isTarget) {
          }
          
          // Log pour déboguer le message "Tu deviens la cible"
          if ((p as any)['_rouletteResult'] === 'Tu deviens la cible !') {
          }
          
          return result;
        });
        io.to(roomId).emit('round_results', { results });
        // Nettoyage des champs temporaires
        room.players.forEach((p: Player) => { 
          delete (p as any)['_pointsBefore']; 
          delete (p as any)['_rouletteResult']; 
          delete (p as any)._lastCorrect; 
          delete (p as any)._shotTargetThisRound;
          delete (p as any)._shotThisRound;
          delete (p as any)._eliminatedThisRound; // Nettoyer le flag d'élimination du round
          // NOTE: Ne PAS supprimer _hasShield ici, il doit persister jusqu'à ce que la cible soit touchée ou réponde mal
        });
        // Attendre 2s avant d'envoyer la prochaine question ou la fin de partie
        setTimeout(() => {
          room.currentQuestionIndex = (room.currentQuestionIndex || 0) + 1;
          room.answersGiven = [];
          (room as any).activePlayersAtRoundStart = undefined;
          
          // MESURE SPÉCIALE : Doubler tous les points après 10 questions
          if (room.currentQuestionIndex === 10) {
            
            // Doubler les points de tous les joueurs actifs
            room.players.forEach((p: Player) => {
              if (p.status === 'active') {
                const oldPoints = p.points;
                p.points *= 2;
              }
            });
            
            // Envoyer une notification à tous les joueurs
            io.to(roomId).emit('points_doubled', {
              message: '🎉 Tous les points ont été doublés ! 🎉',
              players: room.players.map((p: Player) => ({
                id: p.id,
                name: p.name,
                points: p.points,
                status: p.status
              }))
            });
            
            // Mettre à jour l'affichage des joueurs
            io.to(roomId).emit('players_update', {
              players: room.players.map((p: Player) => ({
                ...p,
                targetRound: (p as any)._targetRound,
                hasShield: !!(p as any)._hasShield
              })),
              masterId: room.masterId,
              started: room.started,
              id: room.id,
            });
          }
          
          // Fin de partie : plus de questions
          const questions = (room as any).questions as Question[];
          if (room.currentQuestionIndex >= questions.length) {
            // Cherche le gagnant (dernier joueur actif)
            const stillActive = room.players.filter((p: Player) => p.status === 'active');
            if (stillActive.length === 1) {
              io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            } else if (stillActive.length === 0) {
              // Égalité : tous éliminés sur le même round
              const justEliminated = room.players.filter((p: Player) => p.status === 'eliminated' && p.points <= 0);
              io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map((p: Player) => p.name), allPlayerStats: getAllPlayerStats(room) });
            } else {
              io.to(roomId).emit('game_over', { reason: 'no_more_questions', allPlayerStats: getAllPlayerStats(room) });
            }
            emitAvailableRoomsUpdate();
            return;
          }
          // Fin de partie : un seul joueur actif (après reveal)
          const stillActive = room.players.filter((p: Player) => p.status === 'active');
          if (stillActive.length === 1) {
            io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          } else if (stillActive.length === 0) {
            // Égalité : tous éliminés sur le même round
            const justEliminated = room.players.filter((p: Player) => p.status === 'eliminated' && p.points <= 0);
            io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map((p: Player) => p.name), allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          }
          // Sinon, prochaine question
          emitQuestion(room, room.currentQuestionIndex);
        }, 2000);
      }
      callback({ correct: isCorrect, points: player.points, nextQuestion: questions[room.currentQuestionIndex] });
      io.to(roomId).emit('players_update', {
        players: room.players.map((p: Player) => ({
          ...p,
          targetRound: (p as any)._targetRound,
          hasShield: !!(p as any)._hasShield
        })),
        masterId: room.masterId,
        started: room.started,
        id: room.id,
      });
      
      // Log pour déboguer la transmission du bouclier
      room.players.forEach((p: Player) => {
        if (p.isTarget) {
        }
      });
    });

    /**
     * Handler pour le choix roulette russe
     * - Empêche l'appel si le joueur n'est pas concerné
     * - Applique l'effet roulette
     */
    socket.on('roulette_choice', (roomId: string, choice: 'lose1' | 'roulette' | 'shoot', callback: (result: { points: number; eliminated?: boolean; rouletteResult?: string; error?: string; }) => void, targetId?: string) => {
      const room = roomService.getRoom(roomId);
      if (!room) return;
      const player = room.players.find((p: Player) => p.id === socket.id);
      if (!player || player.status !== 'active') return;
      
      // MESURE ANTI-TRICHE 1: Rate limiting pour les choix roulette
      const now = Date.now();
      if (!(room as any).lastRouletteTime) (room as any).lastRouletteTime = {};
      if (!(room as any).lastRouletteTime[player.id]) (room as any).lastRouletteTime[player.id] = 0;
      
      const timeSinceLastRoulette = now - (room as any).lastRouletteTime[player.id];
      if (timeSinceLastRoulette < 500) {
        if (callback) callback({ points: player.points, error: 'Choix trop rapide. Attendez un peu.' });
        return;
      }
      (room as any).lastRouletteTime[player.id] = now;
      
      // MESURE ANTI-TRICHE 2: Validation du choix
      if (!['lose1', 'roulette', 'shoot'].includes(choice)) {
        if (callback) callback({ points: player.points, error: 'Choix invalide.' });
        return;
      }
      
      if (!room.answersGiven || room.answersGiven.includes(player.id)) {
        if (callback) callback({ points: player.points, error: 'Déjà répondu ou non concerné.' });
        return;
      }
      if (typeof (player as any)['_pointsBefore'] !== 'number') (player as any)['_pointsBefore'] = player.points;
      
      // Réinitialise le flag shotTargetThisRound pour tous les joueurs au début du choix
      room.players.forEach((p: Player) => { (p as any)._shotTargetThisRound = false; });
      
      if (choice === 'lose1') {
        player.points -= 1;
        (player as any)['_rouletteResult'] = 'Tu as perdu 1 point.';
        (player as any)._lastCorrect = false;
        // Si le joueur est une cible, il perd son bouclier
        if (player.isTarget) {
          (player as any)._hasShield = false;
        }
        room.answersGiven.push(player.id);
        // MAJ stats : mauvaise réponse et points perdus
        if (room.playerStats && room.playerStats[player.id]) {
          room.playerStats[player.id]!.totalAnswers++;
        }
        checkElimination(player, room, io, roomId, (result: any) => {
          // Callback pour l'élimination (ne rien faire de spécial)
        }, false, (player as any)['_rouletteResult']);
        if (callback) callback({ points: player.points });
        io.to(roomId).emit('players_update', {
          players: room.players.map((p: Player) => ({
            ...p,
            targetRound: (p as any)._targetRound,
            hasShield: !!(p as any)._hasShield
          })),
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      } else if (choice === 'roulette') {
        // Roulette russe : rien, -2, -8, ou devenir la cible
        let outcomes: string[] = ['nothing', '-2', '-8', 'target'];
        if (player.isTarget) {
          // Si déjà cible, on retire 'target' des issues possibles
          outcomes = ['nothing', '-2', '-8'];
        }
        const result = outcomes[Math.floor(Math.random() * outcomes.length)];
        let rouletteResult = '';
        switch (result) {
          case 'nothing':
            rouletteResult = 'Rien ne se passe.';
            break;
          case '-2':
            player.points -= 2;
            if (room.playerStats && room.playerStats[player.id]) {
              room.playerStats[player.id]!.totalAnswers++;
            }
            rouletteResult = 'Tu perds 2 points !';
            break;
          case '-8':
            player.points -= 8;
            if (room.playerStats && room.playerStats[player.id]) {
              room.playerStats[player.id]!.totalAnswers++;
            }
            rouletteResult = 'Tu perds 8 points !';
            break;
          case 'target':
            room.players.forEach((p: Player) => { if (p.id !== player.id) p.isTarget = false; });
            player.isTarget = true;
            // Stocke le round courant comme round où le joueur est devenu cible
            (player as any)._targetRound = room.currentQuestionIndex;
            rouletteResult = 'Tu deviens la cible !';
            break;
        }
        (player as any)['_rouletteResult'] = rouletteResult;
        (player as any)._lastCorrect = false;
        // Si le joueur est une cible, il perd son bouclier
        if (player.isTarget) {
          (player as any)._hasShield = false;
        }
        room.answersGiven.push(player.id);
        checkElimination(player, room, io, roomId, (result: any) => {
          // Callback pour l'élimination (ne rien faire de spécial)
        }, false, (player as any)['_rouletteResult']);
        if (callback) callback({ points: player.points });
        io.to(roomId).emit('players_update', {
          players: room.players.map((p: Player) => ({
            ...p,
            targetRound: (p as any)._targetRound,
            hasShield: !!(p as any)._hasShield
          })),
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      } else if (choice === 'shoot') {
        // MESURE ANTI-TRICHE 3: Validation du tir sur cible
        if (!targetId || typeof targetId !== 'string') {
          if (callback) callback({ points: player.points, error: 'ID de cible invalide.' });
          return;
        }
        
        // Gestion du tir sur la cible
        
        // Vérifier que targetId est fourni
        if (!targetId) {
          if (callback) callback({ points: player.points, error: 'Aucune cible spécifiée.' });
          return;
        }
        
        // Trouver la cible spécifiée
        const target = room.players.find((p: Player) => 
          p.id === targetId && 
          p.id !== player.id // Le joueur ne peut pas se tirer dessus lui-même
        );
        
        if (!target) {
          if (callback) callback({ points: player.points, error: 'Cible non trouvée.' });
          return;
        }
        
        // Vérifier que la cible peut être visée (soit isTarget, soit a un targetRound défini)
        const hasTargetRound = typeof (target as any)._targetRound === 'number';
        if (!target.isTarget && !hasTargetRound) {
          if (callback) callback({ points: player.points, error: 'Cette cible ne peut pas être visée.' });
          return;
        }
        
        // Vérifier que la cible n'est pas éliminée (on ne peut pas tirer sur une cible éliminée)
        if (target.status === 'eliminated') {
          if (callback) callback({ points: player.points, error: 'Cette cible a été éliminée.' });
          return;
        }
        
        
        // Vérifie si la cible peut être visée (round actuel >= round où elle est devenue cible + 1)
        const targetRound = (target as any)._targetRound;
        if (typeof targetRound === 'number' && room.currentQuestionIndex <= targetRound) {
          if (callback) callback({ points: player.points, error: 'La cible ne peut pas être visée au round où elle est devenue cible.' });
          return;
        }
        
        // Vérifie si le joueur a déjà tiré sur la cible ce round
        if ((target as any)._shotThisRound?.includes(player.id)) {
          if (callback) callback({ points: player.points, error: 'Tu as déjà tiré sur la cible ce round.' });
          return;
        }
        
        // Si le joueur qui tire est une cible, il perd son bouclier
        if (player.isTarget) {
          (player as any)._hasShield = false;
        }
        
        // Vérifie si la cible a un bouclier (a bien répondu à la question précédente)
        // Utiliser un flag spécifique au bouclier qui persiste entre les questions
        const targetHasShield = !!(target as any)._hasShield;
        
        if (targetHasShield) {
          // La cible a un bouclier, elle ne perd PAS de points
          // Le joueur qui tire perd 1 point (le bouclier renvoie le tir)
          if (typeof (player as any)['_pointsBefore'] !== 'number') (player as any)['_pointsBefore'] = player.points;
          player.points -= 1;
          (player as any)['_rouletteResult'] = `Tu as tiré sur la cible, mais elle avait un bouclier ! Tu perds 1 point.`;
          (player as any)._lastCorrect = false;
          (target as any)['_rouletteResult'] = 'Tu as été visé mais ton bouclier t\'a protégé !';
          // IMPORTANT: La cible garde ses points et son statut correct
          // Le bouclier reste actif pour ce round et les suivants jusqu'à ce que la cible réponde mal
        } else {
          // La cible n'a pas de bouclier, elle perd 1 point
          if (typeof (target as any)['_pointsBefore'] !== 'number') (target as any)['_pointsBefore'] = target.points;
          target.points -= 1;
          (player as any)['_rouletteResult'] = `Tu as tiré sur la cible.`;
          (player as any)._lastCorrect = false;
          (target as any)['_rouletteResult'] = 'Tu as été visé par un autre joueur !';
          (target as any)._lastCorrect = false;
        }
        
        // IMPORTANT: Ne PAS supprimer le bouclier de la cible après avoir été touchée
        // Le bouclier doit rester actif jusqu'à ce que la cible réponde mal à une question
        // (target as any)._hasShield = false; // SUPPRIMÉ - le bouclier persiste
        
        room.answersGiven.push(player.id);
        
        // MAJ stats : points donnés à la cible
        if (room.playerStats && room.playerStats[player.id]) {
          room.playerStats[player.id]!.targetedCount++;
        }
        if (room.playerStats && room.playerStats[target.id]) {
          room.playerStats[target.id]!.totalAnswers++;
        }
        // Flag pour le reveal : ce joueur a tiré sur la cible ce round
        (player as any)._shotTargetThisRound = true;
        // Marquer que ce joueur a tiré sur la cible ce round
        (target as any)._shotThisRound = (target as any)._shotThisRound || [];
        (target as any)._shotThisRound.push(player.id);
        
        
        // Vérifie élimination de la cible seulement si elle a perdu des points (pas de bouclier)
        if (!targetHasShield) {
          const eliminated = checkElimination(target, room, io, roomId, (result: any) => {
            // Callback pour l'élimination de la cible (ne rien faire de spécial)
          }, false, (target as any)['_rouletteResult']);
          if (eliminated) {
            target.isTarget = false;
          }
        }
        // NOTE: Si la cible a un bouclier, elle ne peut pas être éliminée par ce tir
        
        // Vérifie élimination du joueur qui tire s'il a perdu des points (bouclier)
        if (targetHasShield) {
          const eliminated = checkElimination(player, room, io, roomId, (result: any) => {
            // Callback pour l'élimination du tireur (ne rien faire de spécial)
          }, false, (player as any)['_rouletteResult']);
          if (eliminated) {
          }
        }
        
        if (callback) callback({ points: player.points });
        io.to(roomId).emit('players_update', {
          players: room.players.map((p: Player) => ({
            ...p,
            targetRound: (p as any)._targetRound,
            hasShield: !!(p as any)._hasShield
          })),
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      }
      
      // Vérifie si tous les joueurs ont répondu (après roulette OU perte de point OU shoot)
      // NE PAS recalculer activePlayersAtRoundStart ici, utiliser celui initialisé au début de la question
      room.answersGiven = room.answersGiven || [];
      if ((room.answersGiven as string[]).length >= (room as any).activePlayersAtRoundStart.length) {
        // Construction des résultats de round - seulement les joueurs actifs et éliminés du round actuel
        const playersToInclude = room.players.filter((p: Player) => 
          p.status === 'active' || 
          (p.status === 'eliminated' && (p as any)._eliminatedThisRound)
        );
        
        const results: PlayerRoundResult[] = playersToInclude.map((p: Player) => {
          const result = {
            id: p.id,
            name: p.name,
            photoUrl: p.photoUrl,
            pointsBefore: typeof (p as any)['_pointsBefore'] === 'number' ? (p as any)['_pointsBefore'] : p.points, // fallback
            pointsAfter: p.points,
            correct: !!(p as any)._lastCorrect,
            eliminated: p.status === 'eliminated',
            rouletteResult: (p as any)['_rouletteResult'],
            isTarget: p.isTarget,
            targetRound: (p as any)._targetRound,
            stats: room.playerStats ? room.playerStats[p.id] : undefined,
            shotTargetThisRound: !!(p as any)._shotTargetThisRound,
            hasShield: !!(p as any)._hasShield, // Bouclier si le flag _hasShield est défini
          };
          
          // Log pour déboguer le bouclier
          if (p.isTarget) {
          }
          
          // Log pour déboguer le message "Tu deviens la cible"
          if ((p as any)['_rouletteResult'] === 'Tu deviens la cible !') {
          }
          
          return result;
        });
        io.to(roomId).emit('round_results', { results });
        // Nettoyage des champs temporaires
        room.players.forEach((p: Player) => { 
          delete (p as any)['_pointsBefore']; 
          delete (p as any)['_rouletteResult']; 
          delete (p as any)._lastCorrect; 
          delete (p as any)._shotTargetThisRound;
          delete (p as any)._shotThisRound;
          delete (p as any)._eliminatedThisRound; // Nettoyer le flag d'élimination du round
          // NOTE: Ne PAS supprimer _hasShield ici, il doit persister jusqu'à ce que la cible soit touchée ou réponde mal
        });
        // Attendre 2s avant d'envoyer la prochaine question ou la fin de partie
        setTimeout(() => {
          room.currentQuestionIndex = (room.currentQuestionIndex || 0) + 1;
          room.answersGiven = [];
          (room as any).activePlayersAtRoundStart = undefined;
          
          // MESURE SPÉCIALE : Doubler tous les points après 10 questions
          if (room.currentQuestionIndex === 10) {
            
            // Doubler les points de tous les joueurs actifs
            room.players.forEach((p: Player) => {
              if (p.status === 'active') {
                const oldPoints = p.points;
                p.points *= 2;
              }
            });
            
            // Envoyer une notification à tous les joueurs
            io.to(roomId).emit('points_doubled', {
              message: '🎉 Tous les points ont été doublés ! 🎉',
              players: room.players.map((p: Player) => ({
                id: p.id,
                name: p.name,
                points: p.points,
                status: p.status
              }))
            });
            
            // Mettre à jour l'affichage des joueurs
            io.to(roomId).emit('players_update', {
              players: room.players.map((p: Player) => ({
                ...p,
                targetRound: (p as any)._targetRound,
                hasShield: !!(p as any)._hasShield
              })),
              masterId: room.masterId,
              started: room.started,
              id: room.id,
            });
          }
          
          // Fin de partie : plus de questions
          const questions = (room as any).questions as Question[];
          if (room.currentQuestionIndex >= questions.length) {
            // Cherche le gagnant (dernier joueur actif)
            const stillActive = room.players.filter((p: Player) => p.status === 'active');
            if (stillActive.length === 1) {
              io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            } else if (stillActive.length === 0) {
              // Égalité : tous éliminés sur le même round
              const justEliminated = room.players.filter((p: Player) => p.status === 'eliminated' && p.points <= 0);
              io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map((p: Player) => p.name), allPlayerStats: getAllPlayerStats(room) });
            } else {
              io.to(roomId).emit('game_over', { reason: 'no_more_questions', allPlayerStats: getAllPlayerStats(room) });
            }
            emitAvailableRoomsUpdate();
            return;
          }
          // Fin de partie : un seul joueur actif (après reveal)
          const stillActive = room.players.filter((p: Player) => p.status === 'active');
          if (stillActive.length === 1) {
            io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          } else if (stillActive.length === 0) {
            // Égalité : tous éliminés sur le même round
            const justEliminated = room.players.filter((p: Player) => p.status === 'eliminated' && p.points <= 0);
            io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map((p: Player) => p.name), allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          }
          // Sinon, prochaine question
          emitQuestion(room, room.currentQuestionIndex);
        }, 2000);
      }
    });

    /**
     * Vérifie l'élimination d'un joueur, envoie les events et exécute le callback si besoin
     * Ajout d'un paramètre skipGameOver pour ne pas envoyer game_over directement
     */
    function checkElimination(player: Player, room: any, io: Server, roomId: string, callback: Function, correct?: boolean, rouletteResult?: string, skipGameOver?: boolean) {
      if (player.points <= 0) {
        player.status = 'eliminated';
        // Marquer que ce joueur a été éliminé ce round
        (player as any)._eliminatedThisRound = true;
        callback({ correct, points: player.points, eliminated: true, rouletteResult });
        io.to(roomId).emit('players_update', {
          players: room.players.map((p: Player) => ({
            ...p,
            targetRound: (p as any)._targetRound,
            hasShield: !!(p as any)._hasShield
          })),
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
        // MAJ stats : round d'élimination
        if (room.playerStats && room.playerStats[player.id]) {
          room.playerStats[player.id].survivalRound = room.currentQuestionIndex || 0;
        }
        return true;
      }
      return false;
    }

    // Handler pour lister les rooms ouvertes
    socket.on('list_open_rooms', (callback: (rooms: { id: string, players: number }[]) => void) => {
      const openRooms = roomService.listOpenRooms().map(room => ({ id: room.id, players: room.players.length }));
      callback(openRooms);
    });

    socket.on('leave_room', (roomId: string, callback?: () => void) => {
      const room = roomService.getRoom(roomId);
      if (!room) return;
      
      const player = room.players.find((p: Player) => p.id === socket.id);
      if (!player) return;
      
      const remainingPlayers = room.players.filter((p: Player) => p.id !== socket.id);
      
      // Si le joueur qui part est le MJ
      if (room.masterId === socket.id) {
        if (remainingPlayers.length === 0) {
          // Room vide, on la ferme
          io.to(roomId).emit('room_closed');
          roomService.removePlayerFromRoom(roomId, socket.id);
        } else {
          // Il y a encore des joueurs, on transmet le rôle de MJ
          const newMaster = remainingPlayers[0];
          if (newMaster) {
            roomService.transferMasterRole(roomId, newMaster.id);
            
            // Si la partie a commencé, marquer le joueur comme éliminé au lieu de le retirer
            if (room.started) {
              // Retirer le joueur de la question active s'il y en a une en cours
              removePlayerFromActiveQuestion(room, socket.id);
              
              player.status = 'eliminated';
              player.points = 0; // Élimination par abandon
              // Marquer que ce joueur a été éliminé ce round
              (player as any)._eliminatedThisRound = true;
            } else {
              // Partie pas encore commencée, retirer normalement
              roomService.removePlayerFromRoom(roomId, socket.id);
            }
            
            // Notifier tous les joueurs du changement de MJ
            io.to(roomId).emit('master_changed', { 
              newMasterId: newMaster.id, 
              newMasterName: newMaster.name 
            });
            io.to(roomId).emit('players_update', {
              players: room.players.map((p: Player) => ({
                ...p,
                targetRound: (p as any)._targetRound,
                hasShield: !!(p as any)._hasShield
              })),
              masterId: room.masterId,
              started: room.started,
              id: room.id,
            });
          }
        }
      } else {
        // Un joueur normal part
        if (room.started) {
          // Retirer le joueur de la question active s'il y en a une en cours
          removePlayerFromActiveQuestion(room, socket.id);
          
          // Si la partie a commencé, marquer le joueur comme éliminé au lieu de le retirer
          player.status = 'eliminated';
          player.points = 0; // Élimination par abandon
          // Marquer que ce joueur a été éliminé ce round
          (player as any)._eliminatedThisRound = true;
        } else {
          // Partie pas encore commencée, retirer normalement
          roomService.removePlayerFromRoom(roomId, socket.id);
        }
        
        io.to(roomId).emit('players_update', {
          players: room.players.map((p: Player) => ({
            ...p,
            targetRound: (p as any)._targetRound,
            hasShield: !!(p as any)._hasShield
          })),
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      }
      
      // Mise à jour de la liste des rooms
      io.emit('rooms_update', roomService.listOpenRooms());
      if (callback) callback();
    });

    socket.on('disconnect', () => {
      let roomsChanged = false;
      // Parcours toutes les rooms pour voir si le MJ ou un joueur se déconnecte
      const openRooms = roomService.listOpenRooms();
      for (const room of openRooms) {
        const player = room.players.find((p: Player) => p.id === socket.id);
        if (!player) continue;
        
        if (room.masterId === socket.id) {
          // Le MJ se déconnecte
          const remainingPlayers = room.players.filter((p: Player) => p.id !== socket.id);
          if (remainingPlayers.length === 0) {
            // Room vide, on la ferme
            io.to(room.id).emit('room_closed');
            roomService.removePlayerFromRoom(room.id, socket.id);
          } else {
            // Transmission automatique du rôle au premier joueur disponible
            const newMaster = remainingPlayers[0];
            if (newMaster) {
              roomService.transferMasterRole(room.id, newMaster.id);
              
              // Si la partie a commencé, marquer le joueur comme éliminé au lieu de le retirer
              if (room.started) {
                // Retirer le joueur de la question active s'il y en a une en cours
                removePlayerFromActiveQuestion(room, socket.id);
                
                player.status = 'eliminated';
                player.points = 0; // Élimination par abandon
                // Marquer que ce joueur a été éliminé ce round
                (player as any)._eliminatedThisRound = true;
              } else {
                // Partie pas encore commencée, retirer normalement
                roomService.removePlayerFromRoom(room.id, socket.id);
              }
              
              // Notifier tous les joueurs du changement de MJ
              io.to(room.id).emit('master_changed', { 
                newMasterId: newMaster.id, 
                newMasterName: newMaster.name 
              });
              io.to(room.id).emit('players_update', {
                players: room.players.map((p: Player) => ({
                  ...p,
                  targetRound: (p as any)._targetRound,
                  hasShield: !!(p as any)._hasShield
                })),
                masterId: room.masterId,
                started: room.started,
                id: room.id,
              });
              roomsChanged = true;
            }
          }
        } else if (room.players.some((p: Player) => p.id === socket.id)) {
          // Un joueur normal se déconnecte
          if (room.started) {
            // Retirer le joueur de la question active s'il y en a une en cours
            removePlayerFromActiveQuestion(room, socket.id);
            
            // Si la partie a commencé, marquer le joueur comme éliminé au lieu de le retirer
            player.status = 'eliminated';
            player.points = 0; // Élimination par abandon
            // Marquer que ce joueur a été éliminé ce round
            (player as any)._eliminatedThisRound = true;
          } else {
            // Partie pas encore commencée, retirer normalement
            roomService.removePlayerFromRoom(room.id, socket.id);
          }
          
          // Mettre à jour les autres joueurs
          io.to(room.id).emit('players_update', {
            players: room.players.map((p: Player) => ({
              ...p,
              targetRound: (p as any)._targetRound,
              hasShield: !!(p as any)._hasShield
            })),
            masterId: room.masterId,
            started: room.started,
            id: room.id,
          });
          roomsChanged = true;
        }
      }
      if (roomsChanged) {
        const updatedOpenRooms = roomService.listOpenRooms();
        io.emit('rooms_update', updatedOpenRooms);
        emitAvailableRoomsUpdate();
      }
    });
  });
}

// Ajout d'une fonction utilitaire pour générer la liste complète des stats à envoyer
function getAllPlayerStats(room: any) {
  return room.players.map((p: any) => ({
    id: p.id,
    name: p.name,
    photoUrl: p.photoUrl,
    points: p.points,
    eliminated: p.status === 'eliminated',
    stats: room.playerStats ? room.playerStats[p.id] : undefined,
  }));
} 