"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { WebcamCapture } from '@/components/WebcamCapture';
import { useSocket } from '@hooks/useSocket';
import type { CreatePlayerData } from '@/types';

export default function JoinGame() {
  const [roomId, setRoomId] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { socket } = useSocket();
  const router = useRouter();

  const handleJoinRoom = () => {
    console.log('[Join] handleJoinRoom called', { pseudo, roomId, socket });
    if (!pseudo || !roomId || !socket) {
      console.log('[Join] Missing field', { pseudo, roomId, socket });
      return;
    }
    setLoading(true);
    setError('');
    const player: CreatePlayerData = {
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
          <Button className="mt-6 w-full" onClick={handleJoinRoom} loading={loading} disabled={!pseudo || !roomId || !socket}>
            Rejoindre la partie
          </Button>
          {error && <div className="text-red-500 text-sm mt-2 text-center">{error}</div>}
        </div>
      </main>
    </div>
  );
} 