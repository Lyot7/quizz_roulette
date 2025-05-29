"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@components/Button';
import { WebcamCapture } from '@components/WebcamCapture';
import { useSocket } from '@hooks/useSocket';
// @ts-ignore
import type { Player } from '@types/game';

export default function JoinGame() {
  const [roomId, setRoomId] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [openRooms, setOpenRooms] = useState<{ id: string, players: number }[]>([]);
  const { socket, fetchOpenRooms } = useSocket();
  const router = useRouter();

  useEffect(() => {
    if (!socket) return;
    fetchOpenRooms().then(rooms => setOpenRooms(rooms));
    const handleRoomsUpdate = (rooms: { id: string, players: number }[]) => {
      setOpenRooms(prev => {
        if (
          prev.length === rooms.length &&
          prev.every((r, i) => r.id === rooms[i].id && r.players === rooms[i].players)
        ) {
          return prev;
        }
        return rooms;
      });
    };
    socket.on('rooms_update', handleRoomsUpdate);
    return () => {
      socket.off('rooms_update', handleRoomsUpdate);
    };
  }, [socket, socket?.id, fetchOpenRooms]);

  // Rafraîchit la liste des rooms quand l'onglet redevient actif (retour arrière, alt-tab, etc.)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchOpenRooms().then(rooms => setOpenRooms(rooms));
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [fetchOpenRooms]);

  const handleJoinRoom = () => {
    console.log('[Join] handleJoinRoom called', { pseudo, roomId, socket });
    if (!pseudo || !roomId || !socket) {
      console.log('[Join] Missing field', { pseudo, roomId, socket });
      return;
    }
    setLoading(true);
    setError('');
    const player: Partial<Player> = {
      name: pseudo,
      photoUrl: photo || undefined,
    };
    console.log('[Join] Emitting join_room', { roomId, player });
    socket.emit('join_room', roomId, player, (success: boolean) => {
      setLoading(false);
      console.log('[Join] join_room callback', { success });
      if (success) {
        router.push(`/room/${roomId}`);
      } else {
        setError("Impossible de rejoindre la room (ID incorrect ou room pleine)");
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
      <main className="w-full max-w-md flex flex-col items-center gap-8">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Rejoindre une partie</h1>
        <div className="w-full flex flex-col gap-4 bg-white rounded-lg shadow p-6">
          <label className="font-medium text-neutral-700">Code de la room</label>
          <input
            className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400"
            value={roomId}
            onChange={e => setRoomId(e.target.value)}
            placeholder="Ex: 4F7A2B"
            maxLength={8}
            required
          />
          {openRooms.filter(room => room.players > 0).length > 0 && (
            <div>
              <div className="font-medium text-neutral-700 mb-2">Rooms ouvertes :</div>
              <div className="flex flex-col gap-2 mb-4">
                {openRooms.filter(room => room.players > 0).map(room => (
                  <button
                    key={room.id}
                    className={`border rounded px-3 py-2 text-left hover:bg-neutral-100 transition ${roomId === room.id ? 'bg-neutral-200 border-neutral-400' : ''}`}
                    onClick={() => setRoomId(room.id)}
                  >
                    <span className="font-mono font-bold">{room.id}</span> <span className="text-xs text-neutral-500">({room.players} joueur{room.players > 1 ? 's' : ''})</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="font-medium text-neutral-700 mt-4">Pseudo</label>
          <input
            className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-400"
            value={pseudo}
            onChange={e => setPseudo(e.target.value)}
            placeholder="Votre pseudo"
            maxLength={20}
            required
          />
          <label className="font-medium text-neutral-700 mt-4">Photo de profil (optionnel)</label>
          <WebcamCapture onCapture={setPhoto} onSkip={() => setPhoto(null)} />
          <Button className="mt-6 w-full" onClick={handleJoinRoom} loading={loading} disabled={!pseudo || !roomId}>
            Rejoindre la partie
          </Button>
          {error && <div className="text-red-500 text-sm mt-2 text-center">{error}</div>}
        </div>
      </main>
    </div>
  );
} 