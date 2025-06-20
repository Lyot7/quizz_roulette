import { Server, Socket } from 'socket.io';
import { RoomService } from '../services/roomService';
// @ts-ignore
import type { Player, PlayerRoundResult } from '@/types/game';
import questions from '../data/questions.json';
import { Question } from '../../../types/quiz';
import { RoomSummary } from '../../../types/room';
import { shuffle } from '../utils/shuffle';

export function registerGameHandlers(io: Server, roomService: RoomService) {
  // Fonction pour émettre la liste des rooms disponibles à tous les clients
  const emitAvailableRoomsUpdate = () => {
    console.log('[Server] emitAvailableRoomsUpdate called');
    const roomsMap = roomService.getAllRooms();
    console.log('[Server] All rooms in update:', Array.from(roomsMap.values()).map((r: any) => ({ id: r.id, started: r.started, players: r.players.length })));
    
    const availableRooms: RoomSummary[] = Array.from(roomsMap.values())
      .filter((room: any) => !room.started && room.players.length > 0 && room.players.length < 10)
      .map((room: any) => ({
        id: room.id,
        players: room.players.length,
        maxPlayers: 10,
        status: room.started ? 'playing' : 'waiting'
      }));
    
    console.log('[Server] Emitting available_rooms_update:', availableRooms);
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
      roomService.addPlayer(room.id, newPlayer);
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
      });
      socket.join(room.id);
      callback(room.id);
      // Notifier tous les clients de la nouvelle liste de rooms
      emitAvailableRoomsUpdate();
    });

    socket.on('get_available_rooms', (callback: (rooms: RoomSummary[]) => void) => {
      console.log('[Server] get_available_rooms requested by', socket.id);
      const roomsMap = roomService.getAllRooms();
      console.log('[Server] All rooms:', Array.from(roomsMap.values()).map((r: any) => ({ id: r.id, started: r.started, players: r.players.length })));
      
      const availableRooms: RoomSummary[] = Array.from(roomsMap.values())
        .filter((room: any) => !room.started && room.players.length > 0 && room.players.length < 10)
        .map((room: any) => ({
          id: room.id,
          players: room.players.length,
          maxPlayers: 10,
          status: room.started ? 'playing' : 'waiting'
        }));
      
      console.log('[Server] Available rooms:', availableRooms);
      callback(availableRooms);
    });

    socket.on('get_players', (roomId: string) => {
      const room = roomService.getRoom(roomId);
      if (room) {
        socket.emit('players_update', {
          players: room.players,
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
      if (room.players.some(p => p.id === socket.id)) {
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
      roomService.addPlayer(roomId, newPlayer);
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
        players: room.players,
        masterId: room.masterId,
        started: room.started,
        id: room.id,
      });
      callback(true);
      emitAvailableRoomsUpdate();
    });

    socket.on('start_game', (roomId: string) => {
      console.log('[Server] start_game received for room', roomId, 'by', socket.id);
      const room = roomService.getRoom(roomId);
      if (!room) {
        console.log('[Server] No room found for', roomId);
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
      console.log('[Server] Emitting question to room', roomId);
      emitQuestion(room, room.currentQuestionIndex);
      emitAvailableRoomsUpdate();
    });

    // Au début de chaque question, stocke la liste des joueurs actifs
    function emitQuestion(room: any, questionIndex: number) {
      const questions = (room as any).questions as Question[];
      (room as any).activePlayersAtRoundStart = room.players.filter((p: any) => p.status === 'active').map((p: any) => p.id);
      io.to(room.id).emit('question', {
        question: questions[questionIndex],
        index: questionIndex,
        total: questions.length
      });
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
      const player = room.players.find(p => p.id === socket.id);
      if (!player || player.status !== 'active') return;
      if (!room.answersGiven) room.answersGiven = [];
      // Empêche plusieurs réponses à la même question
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
      // Vérifie la réponse
      const correctIndexes = currentQuestion.answers.map((a, i) => a.correct ? i : -1).filter(i => i !== -1);
      const isCorrect = correctIndexes.length === answerIndexes.length && correctIndexes.every(idx => answerIndexes.includes(idx));
      const pointsBefore = player.points;
      if (typeof (player as any)['_pointsBefore'] !== 'number') (player as any)['_pointsBefore'] = player.points;
      (player as any)._lastCorrect = isCorrect;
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
      (room as any).activePlayersAtRoundStart = (room as any).activePlayersAtRoundStart || room.players.filter((p: any) => p.status === 'active').map((p: any) => p.id);
      room.answersGiven = room.answersGiven || [];
      if ((room.answersGiven as string[]).length >= (room as any).activePlayersAtRoundStart.length) {
        // Construction des résultats de round
        const results: PlayerRoundResult[] = room.players.map(p => ({
          id: p.id,
          name: p.name,
          photoUrl: p.photoUrl,
          pointsBefore: typeof (p as any)['_pointsBefore'] === 'number' ? (p as any)['_pointsBefore'] : p.points, // fallback
          pointsAfter: p.points,
          correct: !!(p as any)._lastCorrect,
          eliminated: p.status === 'eliminated',
          rouletteResult: (p as any)['_rouletteResult'],
          isTarget: p.isTarget,
          stats: room.playerStats ? room.playerStats[p.id] : undefined,
        }));
        io.to(roomId).emit('round_results', { results });
        // Nettoyage des champs temporaires
        room.players.forEach(p => { delete (p as any)['_pointsBefore']; delete (p as any)['_rouletteResult']; delete (p as any)._lastCorrect; });
        // Attendre 2s avant d'envoyer la prochaine question ou la fin de partie
        setTimeout(() => {
          room.currentQuestionIndex = (room.currentQuestionIndex || 0) + 1;
          room.answersGiven = [];
          (room as any).activePlayersAtRoundStart = undefined;
          // Fin de partie : plus de questions
          const questions = (room as any).questions as Question[];
          if (room.currentQuestionIndex >= questions.length) {
            // Cherche le gagnant (dernier joueur actif)
            const stillActive = room.players.filter(p => p.status === 'active');
            if (stillActive.length === 1) {
              io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            } else if (stillActive.length === 0) {
              // Égalité : tous éliminés sur le même round
              // On prend les joueurs qui viennent d'être éliminés (points === 0 ou moins, status === 'eliminated')
              const justEliminated = room.players.filter(p => p.status === 'eliminated' && p.points <= 0);
              io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map(p => p.name), allPlayerStats: getAllPlayerStats(room) });
            } else {
              io.to(roomId).emit('game_over', { reason: 'no_more_questions', allPlayerStats: getAllPlayerStats(room) });
            }
            emitAvailableRoomsUpdate();
            return;
          }
          // Fin de partie : un seul joueur actif (après reveal)
          const stillActive = room.players.filter(p => p.status === 'active');
          if (stillActive.length === 1) {
            io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          } else if (stillActive.length === 0) {
            // Égalité : tous éliminés sur le même round
            const justEliminated = room.players.filter(p => p.status === 'eliminated' && p.points <= 0);
            io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map(p => p.name), allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          }
          // Sinon, prochaine question
          emitQuestion(room, room.currentQuestionIndex);
        }, 2000);
      }
      callback({ correct: isCorrect, points: player.points, nextQuestion: questions[room.currentQuestionIndex] });
      io.to(roomId).emit('players_update', {
        players: room.players,
        masterId: room.masterId,
        started: room.started,
        id: room.id,
      });
    });

    /**
     * Handler pour le choix roulette russe
     * - Empêche l'appel si le joueur n'est pas concerné
     * - Applique l'effet roulette
     */
    socket.on('roulette_choice', (roomId: string, choice: 'lose1' | 'roulette' | 'shoot', callback: (result: { points: number; eliminated?: boolean; rouletteResult?: string; error?: string; }) => void) => {
      const room = roomService.getRoom(roomId);
      if (!room) return;
      const player = room.players.find(p => p.id === socket.id);
      if (!player || player.status !== 'active') return;
      if (!room.answersGiven || room.answersGiven.includes(player.id)) {
        callback({ points: player.points, error: 'Déjà répondu ou non concerné.' });
        return;
      }
      if (typeof (player as any)['_pointsBefore'] !== 'number') (player as any)['_pointsBefore'] = player.points;
      // Réinitialise le flag shotTargetThisRound pour tous les joueurs au début du choix
      room.players.forEach(p => { (p as any)._shotTargetThisRound = false; });
      if (choice === 'lose1') {
        player.points -= 1;
        (player as any)['_rouletteResult'] = 'Tu as perdu 1 point.';
        (player as any)._lastCorrect = false;
        room.answersGiven.push(player.id);
        // MAJ stats : mauvaise réponse et points perdus
        if (room.playerStats && room.playerStats[player.id]) {
          room.playerStats[player.id]!.totalAnswers++;
        }
        checkElimination(player, room, io, roomId, callback);
        callback({ points: player.points });
        io.to(roomId).emit('players_update', {
          players: room.players,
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
            room.players.forEach(p => { if (p.id !== player.id) p.isTarget = false; });
            player.isTarget = true;
            // Stocke le round courant comme round où le joueur est devenu cible
            (player as any)._targetRound = room.currentQuestionIndex;
            rouletteResult = 'Tu deviens la cible !';
            break;
        }
        (player as any)['_rouletteResult'] = rouletteResult;
        (player as any)._lastCorrect = false;
        room.answersGiven.push(player.id);
        checkElimination(player, room, io, roomId, callback, false, rouletteResult);
        callback({ points: player.points });
        io.to(roomId).emit('players_update', {
          players: room.players,
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      } else if (choice === 'shoot') {
        // Gestion du tir sur la cible
        const target = room.players.find(p => p.isTarget && p.status === 'active');
        if (!target) {
          callback({ points: player.points, error: 'Aucune cible à viser.' });
          return;
        }
        if (target.id === player.id) {
          callback({ points: player.points, error: 'Tu ne peux pas te tirer dessus toi-même.' });
          return;
        }
        // Vérifie si la cible peut être visée (round actuel > round où elle est devenue cible)
        const targetRound = (target as any)._targetRound;
        if (typeof targetRound === 'number' && room.currentQuestionIndex <= targetRound) {
          callback({ points: player.points, error: 'La cible ne peut pas être visée au round où elle est devenue cible.' });
          return;
        }
        // Vérifie si le joueur a déjà tiré sur la cible ce round
        if ((target as any)._shotThisRound?.includes(player.id)) {
          callback({ points: player.points, error: 'Tu as déjà tiré sur la cible ce round.' });
          return;
        }
        if (typeof (target as any)['_pointsBefore'] !== 'number') (target as any)['_pointsBefore'] = target.points;
        target.points -= 1;
        (player as any)['_rouletteResult'] = `Tu as tiré sur la cible.`;
        (player as any)._lastCorrect = false;
        (target as any)['_rouletteResult'] = 'Tu as été visé par un autre joueur !';
        (target as any)._lastCorrect = false;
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
        // Vérifie élimination de la cible
        const eliminated = checkElimination(target, room, io, roomId, () => {}, false, (target as any)['_rouletteResult']);
        if (eliminated) {
          target.isTarget = false;
        }
        callback({ points: player.points });
        io.to(roomId).emit('players_update', {
          players: room.players,
          masterId: room.masterId,
          started: room.started,
          id: room.id,
        });
      }
      // Vérifie si tous les joueurs ont répondu (après roulette OU perte de point OU shoot)
      (room as any).activePlayersAtRoundStart = (room as any).activePlayersAtRoundStart || room.players.filter((p: any) => p.status === 'active').map((p: any) => p.id);
      room.answersGiven = room.answersGiven || [];
      if ((room.answersGiven as string[]).length >= (room as any).activePlayersAtRoundStart.length) {
        // Construction des résultats de round
        const results: PlayerRoundResult[] = room.players.map(p => ({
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
        }));
        io.to(roomId).emit('round_results', { results });
        // Nettoyage des champs temporaires
        room.players.forEach(p => { 
          delete (p as any)['_pointsBefore']; 
          delete (p as any)['_rouletteResult']; 
          delete (p as any)._lastCorrect; 
          delete (p as any)._shotTargetThisRound;
          delete (p as any)._shotThisRound;
        });
        // Attendre 2s avant d'envoyer la prochaine question ou la fin de partie
        setTimeout(() => {
          room.currentQuestionIndex = (room.currentQuestionIndex || 0) + 1;
          room.answersGiven = [];
          (room as any).activePlayersAtRoundStart = undefined;
          // Fin de partie : plus de questions
          const questions = (room as any).questions as Question[];
          if (room.currentQuestionIndex >= questions.length) {
            // Cherche le gagnant (dernier joueur actif)
            const stillActive = room.players.filter(p => p.status === 'active');
            if (stillActive.length === 1) {
              io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            } else if (stillActive.length === 0) {
              // Égalité : tous éliminés sur le même round
              const justEliminated = room.players.filter(p => p.status === 'eliminated' && p.points <= 0);
              io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map(p => p.name), allPlayerStats: getAllPlayerStats(room) });
            } else {
              io.to(roomId).emit('game_over', { reason: 'no_more_questions', allPlayerStats: getAllPlayerStats(room) });
            }
            emitAvailableRoomsUpdate();
            return;
          }
          // Fin de partie : un seul joueur actif (après reveal)
          const stillActive = room.players.filter(p => p.status === 'active');
          if (stillActive.length === 1) {
            io.to(roomId).emit('game_over', { reason: 'last_player', winner: stillActive[0], allPlayerStats: getAllPlayerStats(room) });
            emitAvailableRoomsUpdate();
            return;
          } else if (stillActive.length === 0) {
            // Égalité : tous éliminés sur le même round
            const justEliminated = room.players.filter(p => p.status === 'eliminated' && p.points <= 0);
            io.to(roomId).emit('game_over', { reason: 'draw', names: justEliminated.map(p => p.name), allPlayerStats: getAllPlayerStats(room) });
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
        callback({ correct, points: player.points, eliminated: true, rouletteResult });
        io.to(roomId).emit('players_update', {
          players: room.players,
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
      // Si le joueur est le MJ, on supprime la room
      if (room.masterId === socket.id) {
        io.to(roomId).emit('room_closed');
        roomService.getAllRooms().delete(roomId.toUpperCase());
      } else {
        roomService.removePlayer(socket.id);
      }
      io.emit('rooms_update', roomService.listOpenRooms());
      if (callback) callback();
    });

    socket.on('disconnect', () => {
      let roomsChanged = false;
      // Parcours toutes les rooms pour voir si le MJ ou un joueur se déconnecte
      for (const [roomId, room] of roomService.getAllRooms().entries()) {
        if (room.masterId === socket.id) {
          io.to(roomId).emit('room_closed');
          roomService.getAllRooms().delete(roomId);
          roomsChanged = true;
        } else if (room.players.some(p => p.id === socket.id)) {
          roomService.removePlayer(socket.id);
          roomsChanged = true;
        }
      }
      if (roomsChanged) {
        console.log('[Socket] Déconnexion détectée, nettoyage des rooms vides avant rooms_update...');
        roomService.cleanEmptyRooms();
        const openRooms = roomService.listOpenRooms();
        console.log('[Socket] Rooms ouvertes après nettoyage :', openRooms.map(r => r.id));
        io.emit('rooms_update', openRooms);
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