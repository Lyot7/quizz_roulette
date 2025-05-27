"use client";
import { useEffect, useState } from 'react';
import { useSocket } from '@hooks/useSocket';
import { useParams } from 'next/navigation';
import type { Player } from '@types/game';

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { socket } = useSocket();
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    if (!socket || !socket.emit || !roomId) return;
    socket.emit('get_players', roomId);
    socket.on('players_update', setPlayers);
    return () => {
      socket.off('players_update', setPlayers);
    };
  }, [socket, roomId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
      <main className="w-full max-w-xl flex flex-col items-center gap-8">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Salle {roomId.toUpperCase()}</h1>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 w-full mt-6">
          {players.map((player) => (
            <div key={player.id} className="flex flex-col items-center bg-white rounded-lg shadow p-4">
              {player.photoUrl ? (
                <img src={player.photoUrl} alt={player.name} className="w-20 h-20 rounded-full object-cover mb-2 border-2 border-neutral-200" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-neutral-200 flex items-center justify-center mb-2 text-neutral-400 text-3xl font-bold border-2 border-neutral-200">
                  <span>{player.name[0]?.toUpperCase() || '?'}</span>
                </div>
              )}
              <span className="font-semibold text-neutral-800 text-lg text-center truncate w-full">{player.name}</span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
} 