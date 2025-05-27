import { Server, Socket } from 'socket.io';
import { RoomService } from '../services/roomService';
// @ts-ignore
import type { Player } from '@/types/game';
import questions from '../../../questions/questions.json';
import { Question } from '../../../types/quiz';
import { shuffle } from '../utils/shuffle';

export function registerGameHandlers(io: Server, roomService: RoomService) {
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
      io.to(room.id).emit('players_update', room.players);
      socket.join(room.id);
      callback(room.id);
    });

    socket.on('get_players', (roomId: string) => {
      const room = roomService.getRoom(roomId);
      if (room) {
        socket.emit('players_update', room.players);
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
      io.to(roomId).emit('players_update', room.players);
      callback(true);
    });

    socket.on('start_game', (roomId: string) => {
      const room = roomService.getRoom(roomId);
      if (!room) return;
      room.started = true;
      room.currentQuestionIndex = 0;
      // Mélange les questions et réponses côté serveur pour tous
      const typedQuestions: Question[] = questions as Question[];
      const shuffledQuestions = shuffle(typedQuestions).map(q => ({
        ...q,
        answers: shuffle(q.answers)
      }));
      (room as any).questions = shuffledQuestions;
      io.to(roomId).emit('question', {
        question: shuffledQuestions[0],
        index: 0,
        total: shuffledQuestions.length
      });
    });

    // Handler pour la réponse à une question
    socket.on('answer_question', (roomId: string, answerIndexes: number[], callback: (result: { correct: boolean; points: number; nextQuestion?: any; eliminated?: boolean; }) => void) => {
      const room = roomService.getRoom(roomId);
      if (!room) return;
      const player = room.players.find(p => p.id === socket.id);
      if (!player || player.status !== 'active') return;
      const questions = (room as any).questions as Question[];
      const currentIndex = room.currentQuestionIndex || 0;
      const currentQuestion = questions[currentIndex];
      // Vérifie la réponse
      const correctIndexes = currentQuestion.answers.map((a, i) => a.correct ? i : -1).filter(i => i !== -1);
      const isCorrect = correctIndexes.length === answerIndexes.length && correctIndexes.every(idx => answerIndexes.includes(idx));
      if (isCorrect) {
        player.points += 1;
      } else {
        player.points -= 1; // TODO: roulette russe ou choix
      }
      // Ajoute l'ID du joueur à answersGiven
      if (!room.answersGiven) room.answersGiven = [];
      if (!room.answersGiven.includes(player.id)) {
        room.answersGiven.push(player.id);
      }
      // Vérifie élimination
      if (player.points <= 0) {
        player.status = 'eliminated';
        callback({ correct: isCorrect, points: player.points, eliminated: true });
        io.to(roomId).emit('players_update', room.players);
        return;
      }
      // Si tous les joueurs actifs ont répondu, passe à la question suivante
      const activePlayers = room.players.filter(p => p.status === 'active');
      if (room.answersGiven.length >= activePlayers.length) {
        room.currentQuestionIndex = (room.currentQuestionIndex || 0) + 1;
        room.answersGiven = [];
        if (room.currentQuestionIndex < questions.length) {
          io.to(roomId).emit('question', {
            question: questions[room.currentQuestionIndex],
            index: room.currentQuestionIndex,
            total: questions.length
          });
        }
      }
      callback({ correct: isCorrect, points: player.points, nextQuestion: questions[room.currentQuestionIndex] });
      io.to(roomId).emit('players_update', room.players);
    });

    // ... autres handlers à ajouter (answer_question, roulette, etc.)
  });
} 