"use client";
import { useEffect, useState } from 'react';
import { useSocket } from '@hooks/useSocket';
import { useParams, useRouter } from 'next/navigation';
import type { Player } from '@types/game';
import type { Question } from '../../../../types/quiz';
import { QuestionComponent } from '@components/Question';
import { Button } from '@components/Button';

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { socket } = useSocket();
  const router = useRouter();
  const [room, setRoom] = useState<{ players: Player[]; masterId: string; started: boolean; id: string } | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<{ question: Question; index: number; total: number } | null>(null);
  const [answered, setAnswered] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; points: number; error?: string } | null>(null);
  const [rouletteResult, setRouletteResult] = useState<string | null>(null);
  const [gameOver, setGameOver] = useState<{ reason: string; winner?: Player } | null>(null);
  const [roomClosed, setRoomClosed] = useState(false);

  useEffect(() => {
    if (!socket || !socket.emit || !roomId) return;
    setMyId(socket.id || null);
    socket.emit('get_players', roomId);
    const handleUpdate = (data: any) => setRoom(data);
    const handleQuestion = (data: { question: Question; index: number; total: number }) => {
      console.log('[RoomPage] Received question', data);
      setCurrentQuestion(data);
      setAnswered(false);
      setLastResult(null);
      setRouletteResult(null);
      setGameOver(null);
      setRoom(prev => prev ? { ...prev, started: true } : prev);
    };
    const handleGameOver = (data: { reason: string; winner?: Player }) => {
      setGameOver(data);
      setCurrentQuestion(null);
    };
    const handleRoomClosed = () => {
      setRoomClosed(true);
      setTimeout(() => router.push('/'), 3000);
    };
    socket.on('players_update', handleUpdate);
    socket.on('question', handleQuestion);
    socket.on('game_over', handleGameOver);
    socket.on('room_closed', handleRoomClosed);
    return () => {
      socket.off('players_update', handleUpdate);
      socket.off('question', handleQuestion);
      socket.off('game_over', handleGameOver);
      socket.off('room_closed', handleRoomClosed);
    };
  }, [socket, roomId]);

  if (!room) {
    return <div className="flex items-center justify-center min-h-screen">Chargement...</div>;
  }

  const isMJ = myId && room.masterId === myId;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
      <main className="w-full max-w-xl flex flex-col items-center gap-8">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Salle {room.id.toUpperCase()}</h1>
        {roomClosed && (
          <div className="p-6 bg-white rounded-lg shadow text-center text-red-600 font-bold text-xl">
            La room a été fermée par le MJ. Retour à l'accueil...
          </div>
        )}
        {!room.started && (
          <div className="w-full flex flex-col items-center gap-4 mt-4">
            {isMJ ? (
              <button
                className="px-6 py-3 rounded bg-green-600 text-white font-bold shadow hover:bg-green-700 transition"
                onClick={() => {
                  console.log('[MJ] Emitting start_game', room.id, socket);
                  socket && socket.emit && socket.emit('start_game', room.id);
                }}
              >
                Démarrer la partie
              </button>
            ) : (
              <div className="text-neutral-500 text-center">En attente du MJ pour démarrer la partie…</div>
            )}
          </div>
        )}
        {room.started && currentQuestion && (
          <>
            <QuestionComponent
              question={currentQuestion.question}
              index={currentQuestion.index}
              total={currentQuestion.total}
              onSubmit={selected => {
                if (!socket || !socket.emit) return;
                setAnswered(true);
                socket.emit('answer_question', room.id, selected, (result: { correct: boolean; points: number; error?: string }) => {
                  setLastResult(result);
                });
              }}
              disabled={answered}
            />
            {lastResult && (
              <div className={`mt-4 text-center text-lg font-bold ${lastResult.correct ? 'text-green-600' : 'text-red-500'}`}>
                {lastResult.correct ? 'Bonne réponse !' : 'Mauvaise réponse.'}
                {typeof lastResult.points === 'number' && (
                  <span className="block text-neutral-700 font-normal text-base mt-1">Points : {lastResult.points}</span>
                )}
                {lastResult.error && (
                  <span className="block text-red-400 text-sm mt-1">{lastResult.error}</span>
                )}
                {lastResult.rouletteChoiceNeeded && !rouletteResult && (
                  <div className="mt-4 flex flex-col gap-2 items-center">
                    <div className="text-base text-neutral-700 mb-2">Que veux-tu faire ?</div>
                    <div className="flex gap-4">
                      <Button onClick={() => {
                        if (!socket || !socket.emit) return;
                        socket.emit('roulette_choice', room.id, 'lose1', (res: any) => {
                          setRouletteResult(res.rouletteResult || 'Tu as perdu 1 point.');
                          setLastResult(r => r ? { ...r, points: res.points } : r);
                        });
                      }} className="bg-red-500 hover:bg-red-600 text-white">Perdre 1 point</Button>
                      <Button onClick={() => {
                        if (!socket || !socket.emit) return;
                        socket.emit('roulette_choice', room.id, 'roulette', (res: any) => {
                          setRouletteResult(res.rouletteResult || 'Effet roulette appliqué.');
                          setLastResult(r => r ? { ...r, points: res.points } : r);
                        });
                      }} className="bg-yellow-500 hover:bg-yellow-600 text-white">Jouer à la roulette russe</Button>
                    </div>
                  </div>
                )}
                {rouletteResult && (
                  <div className="mt-4 text-base text-yellow-700 font-semibold">{rouletteResult}</div>
                )}
              </div>
            )}
          </>
        )}
        {gameOver && (
          <div className="mt-8 p-6 bg-white rounded-lg shadow text-center flex flex-col items-center gap-4">
            <div className="text-2xl font-bold text-neutral-900 mb-2">Fin de la partie</div>
            {gameOver.winner ? (
              <div className="text-green-600 text-xl font-semibold">🏆 Gagnant : {gameOver.winner.name}</div>
            ) : (
              <div className="text-neutral-700 text-lg">{gameOver.reason === 'no_more_questions' ? 'Toutes les questions ont été posées.' : 'Fin de partie.'}</div>
            )}
            <div className="mt-4 text-neutral-500">Merci d'avoir joué !</div>
            <div className="flex gap-4 mt-6">
              <Button onClick={() => router.push('/')} className="bg-blue-600 hover:bg-blue-700 text-white">Retour à l'accueil</Button>
              <Button onClick={() => router.push('/create')} className="bg-green-600 hover:bg-green-700 text-white">Rejouer</Button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 w-full mt-6">
          {room.players.map((player) => (
            <div key={player.id} className="flex flex-col items-center bg-white rounded-lg shadow p-4">
              {player.photoUrl ? (
                <img src={player.photoUrl} alt={player.name} className="w-20 h-20 rounded-full object-cover mb-2 border-2 border-neutral-200" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-neutral-200 flex items-center justify-center mb-2 text-neutral-400 text-3xl font-bold border-2 border-neutral-200">
                  <span>{player.name[0]?.toUpperCase() || '?'}</span>
                </div>
              )}
              <span className="font-semibold text-neutral-800 text-lg text-center truncate w-full">{player.name}</span>
              <span className="text-neutral-600 text-base mt-1">{player.points} point{player.points > 1 ? 's' : ''}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
} 