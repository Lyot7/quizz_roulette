import { Server, Socket } from 'socket.io';
import { RoomService } from '../services/roomService';
import { GameLogicService } from '../services/GameLogicService';
import { PlayerService } from '../services/PlayerService';
import { AntiCheatService } from '../services/AntiCheatService';
import { QuestionService } from '../services/QuestionService';
import { NotificationService } from '../services/NotificationService';
import type { Player, CreatePlayerData, RoomSummary } from '../../../types';

/**
 * Contrôleur de jeu refactorisé
 * Responsabilité unique : orchestration des événements Socket.IO
 */
export class GameController {
  private gameLogic: GameLogicService;
  private playerService: PlayerService;
  private antiCheat: AntiCheatService;
  private questionService: QuestionService;
  private notifications: NotificationService;
  
  constructor(
    private io: Server,
    private roomService: RoomService
  ) {
    this.gameLogic = new GameLogicService();
    this.playerService = new PlayerService();
    this.antiCheat = new AntiCheatService();
    this.questionService = new QuestionService();
    this.notifications = new NotificationService(io);
  }
  
  registerHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      // Gestion des rooms
      socket.on('create_room', (playerData: CreatePlayerData, callback: (roomId: string) => void) => {
        const room = this.roomService.createRoom(socket.id);
        const player = this.playerService.createPlayer(socket.id, playerData.name, playerData.photoUrl);
        
        this.roomService.addPlayerToRoom(room.id, player);
        this.initializePlayerStats(room, player.id);
        
        this.notifications.joinRoom(socket.id, room.id);
        this.notifications.emitPlayersUpdate(room.id, room);
        
        callback(room.id);
        this.emitAvailableRoomsUpdate();
      });
      
      socket.on('join_room', (roomId: string, playerData: CreatePlayerData, callback: (success: boolean) => void) => {
        const room = this.roomService.getRoom(roomId);
        if (!room) {
          callback(false);
          return;
        }
        
        // Vérifier si le joueur existe déjà
        if (room.players.some((p: Player) => p.id === socket.id)) {
          callback(true);
          return;
        }
        
        const player = this.playerService.createPlayer(socket.id, playerData.name, playerData.photoUrl);
        const success = this.roomService.addPlayerToRoom(roomId, player);
        
        if (success) {
          this.initializePlayerStats(room, player.id);
          this.notifications.joinRoom(socket.id, roomId);
          this.notifications.emitPlayersUpdate(roomId, room);
          this.emitAvailableRoomsUpdate();
        }
        
        callback(success);
      });
      
      socket.on('start_game', (roomId: string) => {
        const room = this.roomService.getRoom(roomId);
        if (!room || room.masterId !== socket.id) return;
        
        room.started = true;
        room.currentQuestionIndex = 0;
        
        const allQuestions = this.questionService.getAllQuestions();
        const shuffledQuestions = this.gameLogic.initializeQuestions(allQuestions);
        (room as any).questions = shuffledQuestions;
        
        this.emitQuestion(room, room.currentQuestionIndex);
        this.emitAvailableRoomsUpdate();
      });
      
      // Gestion des réponses
      socket.on('answer_question', (roomId: string, answerIndexes: number[], callback: Function) => {
        const room = this.roomService.getRoom(roomId);
        if (!room) return;
        
        const player = room.players.find((p: Player) => p.id === socket.id);
        if (!player || player.status !== 'active') return;
        
        // Validations anti-triche
        const speedCheck = this.antiCheat.validateAnswerSpeed(socket.id);
        if (!speedCheck.valid) {
          callback({ correct: false, points: player.points, error: speedCheck.error });
          return;
        }
        
        const formatCheck = this.antiCheat.validateAnswerFormat(answerIndexes);
        if (!formatCheck.valid) {
          callback({ correct: false, points: player.points, error: formatCheck.error });
          return;
        }
        
        const duplicateCheck = this.antiCheat.checkDuplicateAnswer(socket.id, room.answersGiven || []);
        if (!duplicateCheck.valid) {
          callback({ correct: false, points: player.points, error: duplicateCheck.error });
          return;
        }
        
        const questions = (room as any).questions;
        const currentQuestion = this.gameLogic.getCurrentQuestion(questions, room.currentQuestionIndex || 0);
        if (!currentQuestion) {
          callback({ correct: false, points: player.points, error: 'Question non trouvée.' });
          return;
        }
        
        const indexCheck = this.antiCheat.validateAnswerIndexes(answerIndexes, currentQuestion);
        if (!indexCheck.valid) {
          callback({ correct: false, points: player.points, error: indexCheck.error });
          return;
        }
        
        // Traitement de la réponse
        this.antiCheat.updateLastActionTime(socket.id, 'answer');
        this.processPlayerAnswer(room, player, currentQuestion, answerIndexes, callback);
      });
      
      // Gestion de la roulette
      socket.on('roulette_choice', (roomId: string, choice: 'lose1' | 'roulette' | 'shoot', callback: Function, targetId?: string) => {
        const room = this.roomService.getRoom(roomId);
        if (!room) return;
        
        const player = room.players.find((p: Player) => p.id === socket.id);
        if (!player || player.status !== 'active') return;
        
        // Validations anti-triche
        const speedCheck = this.antiCheat.validateRouletteSpeed(socket.id);
        if (!speedCheck.valid) {
          callback({ points: player.points, error: speedCheck.error });
          return;
        }
        
        const choiceCheck = this.antiCheat.validateRouletteChoice(choice);
        if (!choiceCheck.valid) {
          callback({ points: player.points, error: choiceCheck.error });
          return;
        }
        
        // Vérifier que le joueur peut faire ce choix
        if (!room.answersGiven || room.answersGiven.includes(player.id)) {
          callback({ points: player.points, error: 'Déjà répondu ou non concerné.' });
          return;
        }
        
        this.antiCheat.updateLastActionTime(socket.id, 'roulette');
        this.processRouletteChoice(room, player, choice, targetId, callback);
      });
      
      // Gestion des déconnexions et départs
      socket.on('leave_room', (roomId: string, callback?: () => void) => {
        this.processPlayerLeaving(socket.id, roomId, false);
        if (callback) callback();
      });
      
      socket.on('disconnect', () => {
        this.processPlayerDisconnection(socket.id);
      });
      
      // Utilitaires
      socket.on('get_players', (roomId: string) => {
        const room = this.roomService.getRoom(roomId);
        if (room) {
          this.notifications.emitPlayersUpdate(roomId, room);
        }
      });
      
      socket.on('get_available_rooms', (callback: (rooms: RoomSummary[]) => void) => {
        const openRooms = this.roomService.listOpenRooms();
        const availableRooms: RoomSummary[] = openRooms.map((room: any) => ({
          id: room.id,
          players: room.players.length,
          maxPlayers: room.maxPlayers,
          status: room.started ? 'playing' : 'waiting'
        }));
        callback(availableRooms);
      });
    });
  }
  
  // === MÉTHODES PRIVÉES ===
  
  private processPlayerAnswer(room: any, player: Player, question: any, answerIndexes: number[], callback: Function): void {
    if (!room.answersGiven) room.answersGiven = [];
    
    this.playerService.setPlayerFlag(player, '_pointsBefore', player.points);
    const isCorrect = this.gameLogic.checkAnswer(question, answerIndexes);
    this.playerService.setPlayerFlag(player, '_lastCorrect', isCorrect);
    
    // Gestion de la logique cible
    this.gameLogic.applyTargetLogic(player, isCorrect);
    
    if (isCorrect) {
      player.points = this.gameLogic.calculatePoints(true, player.points);
      room.answersGiven.push(player.id);
      this.updatePlayerStats(room, player.id, { correctAnswers: 1, totalAnswers: 1 });
      
      const eliminated = this.checkAndHandleElimination(room, player);
      callback({ correct: true, points: player.points, eliminated });
      
      this.checkRoundCompletion(room);
    } else {
      this.updatePlayerStats(room, player.id, { totalAnswers: 1 });
      callback({ correct: false, points: player.points, rouletteChoiceNeeded: true });
    }
    
    this.notifications.emitPlayersUpdate(room.id, room);
  }
  
  private processRouletteChoice(room: any, player: Player, choice: string, targetId: string | undefined, callback: Function): void {
    this.playerService.setPlayerFlag(player, '_pointsBefore', player.points);
    
    // Réinitialiser les flags de tir
    room.players.forEach((p: Player) => this.playerService.setPlayerFlag(p, '_shotTargetThisRound', false));
    
    switch (choice) {
      case 'lose1':
        player.points -= 1;
        this.playerService.setPlayerFlag(player, '_rouletteResult', 'Tu as perdu 1 point.');
        this.playerService.setPlayerFlag(player, '_lastCorrect', false);
        
        if (player.isTarget) {
          this.playerService.setShield(player, false);
        }
        
        room.answersGiven.push(player.id);
        this.updatePlayerStats(room, player.id, { totalAnswers: 1 });
        
        this.checkAndHandleElimination(room, player);
        callback({ points: player.points });
        break;
        
      case 'roulette':
        const rouletteResult = this.gameLogic.executeRoulette(player, room.players);
        
        this.playerService.setPlayerFlag(player, '_rouletteResult', rouletteResult.message);
        this.playerService.setPlayerFlag(player, '_lastCorrect', false);
        
        if (rouletteResult.result === 'target') {
          this.playerService.setAsTarget(player, room.currentQuestionIndex);
        }
        
        if (player.isTarget) {
          this.playerService.setShield(player, false);
        }
        
        room.answersGiven.push(player.id);
        
        if (rouletteResult.result === '-2' || rouletteResult.result === '-8') {
          this.updatePlayerStats(room, player.id, { totalAnswers: 1 });
        }
        
        this.checkAndHandleElimination(room, player);
        callback({ points: player.points });
        break;
        
      case 'shoot':
        if (!targetId) {
          callback({ points: player.points, error: 'Aucune cible spécifiée.' });
          return;
        }
        
        const shootValidation = this.antiCheat.validateShootTarget(player.id, targetId, room.players, room.currentQuestionIndex);
        if (!shootValidation.valid) {
          callback({ points: player.points, error: shootValidation.error });
          return;
        }
        
        const target = room.players.find((p: Player) => p.id === targetId);
        if (!target) {
          callback({ points: player.points, error: 'Cible non trouvée.' });
          return;
        }
        
        const targetHasShield = this.playerService.hasShield(target);
        
        if (targetHasShield) {
          // Le bouclier renvoie le tir
          player.points -= 1;
          this.playerService.setPlayerFlag(player, '_rouletteResult', 'Tu as tiré sur la cible, mais elle avait un bouclier ! Tu perds 1 point.');
          this.playerService.setPlayerFlag(target, '_rouletteResult', 'Tu as été visé mais ton bouclier t\'a protégé !');
          
          this.checkAndHandleElimination(room, player);
        } else {
          // La cible prend le tir
          this.playerService.setPlayerFlag(target, '_pointsBefore', target.points);
          target.points -= 1;
          this.playerService.setPlayerFlag(player, '_rouletteResult', 'Tu as tiré sur la cible.');
          this.playerService.setPlayerFlag(target, '_rouletteResult', 'Tu as été visé par un autre joueur !');
          this.playerService.setPlayerFlag(target, '_lastCorrect', false);
          
          this.checkAndHandleElimination(room, target);
        }
        
        this.playerService.setPlayerFlag(player, '_lastCorrect', false);
        this.playerService.setPlayerFlag(player, '_shotTargetThisRound', true);
        
        // Marquer que ce joueur a tiré sur la cible ce round
        const shotThisRound = this.playerService.getPlayerFlag(target, '_shotThisRound') || [];
        shotThisRound.push(player.id);
        this.playerService.setPlayerFlag(target, '_shotThisRound', shotThisRound);
        
        if (player.isTarget) {
          this.playerService.setShield(player, false);
        }
        
        room.answersGiven.push(player.id);
        
        this.updatePlayerStats(room, player.id, { targetedCount: 1 });
        this.updatePlayerStats(room, target.id, { totalAnswers: 1 });
        
        callback({ points: player.points });
        break;
    }
    
    this.notifications.emitPlayersUpdate(room.id, room);
    this.checkRoundCompletion(room);
  }
  
  // === MÉTHODES UTILITAIRES ===
  
  private emitQuestion(room: any, questionIndex: number): void {
    const questions = (room as any).questions;
    (room as any).activePlayersAtRoundStart = this.playerService.getActivePlayers(room.players).map((p: Player) => p.id);
    room.answersGiven = [];
    
    const activePlayers = this.playerService.getActivePlayers(room.players);
    const eliminatedPlayers = this.playerService.getEliminatedPlayers(room.players);
    
    activePlayers.forEach((player: Player) => {
      this.notifications.emitQuestion(player.id, {
        question: questions[questionIndex],
        index: questionIndex,
        total: questions.length
      });
    });
    
    eliminatedPlayers.forEach((player: Player) => {
      this.notifications.emitQuestionSkipped(player.id, {
        index: questionIndex,
        total: questions.length,
        message: 'Vous êtes éliminé. Vous pouvez observer les résultats des autres joueurs.'
      });
    });
  }
  
  private checkAndHandleElimination(room: any, player: Player): boolean {
    if (this.gameLogic.isPlayerEliminated(player.points)) {
      this.playerService.eliminatePlayer(player);
      this.notifications.emitPlayersUpdate(room.id, room);
      
      if (room.playerStats && room.playerStats[player.id]) {
        room.playerStats[player.id].survivalRound = room.currentQuestionIndex || 0;
      }
      
      return true;
    }
    return false;
  }
  
  private checkRoundCompletion(room: any): void {
    const answersGiven = room.answersGiven || [];
    const activePlayersAtStart = (room as any).activePlayersAtRoundStart || [];
    
    if (answersGiven.length >= activePlayersAtStart.length) {
      this.processRoundCompletion(room);
    }
  }
  
  private processRoundCompletion(room: any): void {
    const results = this.gameLogic.buildRoundResults(room.players, (room as any).activePlayersAtRoundStart);
    this.notifications.emitRoundResults(room.id, results);
    
    this.playerService.clearAllTemporaryFlags(room.players);
    
    setTimeout(() => {
      this.processNextRound(room);
    }, 2000);
  }
  
  private processNextRound(room: any): void {
    room.currentQuestionIndex = (room.currentQuestionIndex || 0) + 1;
    room.answersGiven = [];
    (room as any).activePlayersAtRoundStart = undefined;
    
    // Doubler les points après 10 questions
    if (this.gameLogic.shouldDoublePoints(room.currentQuestionIndex)) {
      this.gameLogic.doublePlayerPoints(room.players);
      
      this.notifications.emitPointsDoubled(room.id, {
        message: '🎉 Tous les points ont été doublés ! 🎉',
        players: room.players.map((p: Player) => ({
          id: p.id,
          name: p.name,
          points: p.points,
          status: p.status
        }))
      });
      
      this.notifications.emitPlayersUpdate(room.id, room);
    }
    
    // Vérifier fin de partie
    const questions = (room as any).questions;
    const gameEnd = this.gameLogic.checkGameEnd(room.players);
    
    if (room.currentQuestionIndex >= questions.length || gameEnd.ended) {
      this.handleGameEnd(room, gameEnd);
      return;
    }
    
    this.emitQuestion(room, room.currentQuestionIndex);
  }
  
  private handleGameEnd(room: any, gameEnd: any): void {
    const gameOverData = {
      reason: gameEnd.reason,
      winner: gameEnd.winner,
      allPlayerStats: this.getAllPlayerStats(room)
    };
    
    this.notifications.emitGameOver(room.id, gameOverData);
    this.emitAvailableRoomsUpdate();
  }
  
  private processPlayerLeaving(socketId: string, roomId: string, isDisconnect: boolean): void {
    const room = this.roomService.getRoom(roomId);
    if (!room) return;
    
    const player = room.players.find((p: Player) => p.id === socketId);
    if (!player) return;
    
    const remainingPlayers = room.players.filter((p: Player) => p.id !== socketId);
    
    if (room.masterId === socketId) {
      if (remainingPlayers.length === 0) {
        this.notifications.emitRoomClosed(room.id);
        this.roomService.removePlayerFromRoom(room.id, socketId);
      } else {
        const newMaster = remainingPlayers[0];
        if (newMaster) {
          this.roomService.transferMasterRole(room.id, newMaster.id);
          
          if (room.started) {
            this.removePlayerFromActiveQuestion(room, socketId);
            this.playerService.eliminatePlayer(player);
          } else {
            this.roomService.removePlayerFromRoom(room.id, socketId);
          }
          
          this.notifications.emitMasterChanged(room.id, {
            newMasterId: newMaster.id,
            newMasterName: newMaster.name
          });
          
          this.notifications.emitPlayersUpdate(room.id, room);
        }
      }
    } else {
      if (room.started) {
        this.removePlayerFromActiveQuestion(room, socketId);
        this.playerService.eliminatePlayer(player);
      } else {
        this.roomService.removePlayerFromRoom(room.id, socketId);
      }
      
      this.notifications.emitPlayersUpdate(room.id, room);
    }
    
    this.emitAvailableRoomsUpdate();
  }
  
  private processPlayerDisconnection(socketId: string): void {
    const openRooms = this.roomService.listOpenRooms();
    let roomsChanged = false;
    
    for (const room of openRooms) {
      const player = room.players.find((p: Player) => p.id === socketId);
      if (player) {
        this.processPlayerLeaving(socketId, room.id, true);
        roomsChanged = true;
      }
    }
    
    if (roomsChanged) {
      this.emitAvailableRoomsUpdate();
    }
  }
  
  private removePlayerFromActiveQuestion(room: any, playerId: string): void {
    if ((room as any).activePlayersAtRoundStart) {
      (room as any).activePlayersAtRoundStart = (room as any).activePlayersAtRoundStart.filter((id: string) => id !== playerId);
      
      if (room.answersGiven && !room.answersGiven.includes(playerId)) {
        room.answersGiven.push(playerId);
      }
    }
  }
  
  private initializePlayerStats(room: any, playerId: string): void {
    room.playerStats = room.playerStats || {};
    room.playerStats[playerId] = this.playerService.initializePlayerStats(playerId);
  }
  
  private updatePlayerStats(room: any, playerId: string, stats: any): void {
    if (room.playerStats && room.playerStats[playerId]) {
      Object.keys(stats).forEach(key => {
        if (typeof stats[key] === 'number') {
          room.playerStats[playerId][key] = (room.playerStats[playerId][key] || 0) + stats[key];
        }
      });
    }
  }
  
  private getAllPlayerStats(room: any): any[] {
    return room.players.map((p: any) => ({
      id: p.id,
      name: p.name,
      photoUrl: p.photoUrl,
      points: p.points,
      eliminated: p.status === 'eliminated',
      stats: room.playerStats ? room.playerStats[p.id] : undefined,
    }));
  }
  
  private emitAvailableRoomsUpdate(): void {
    const openRooms = this.roomService.listOpenRooms();
    const availableRooms: RoomSummary[] = openRooms.map((room: any) => ({
      id: room.id,
      players: room.players.length,
      maxPlayers: room.maxPlayers,
      status: room.started ? 'playing' : 'waiting'
    }));
    
    this.notifications.emitAvailableRoomsUpdate(availableRooms);
  }
} 