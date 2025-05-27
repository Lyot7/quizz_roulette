"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@components/Button';
import { WebcamCapture } from '@components/WebcamCapture';
import { useSocket } from '@hooks/useSocket';
import type { Player } from '@types/game';

export default function JoinGame() {
  const [roomId, setRoomId] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const socket = useSocket();
  const router = useRouter();

  const handleJoinRoom = () => {
    if (!pseudo || !roomId || !socket) return;
    setLoading(true);
    setError('');
    const player: Partial<Player> = {
      name: pseudo,
      photoUrl: photo || undefined,
    };
    socket.emit('join_room', roomId, player, (success: boolean) => {
      setLoading(false);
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
            placeholder="Ex: 4f7a2b"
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
          {photo && (
            <img src={photo} alt="Aperçu" className="w-20 h-20 rounded-full object-cover mx-auto mt-2" />
          )}
          <Button className="mt-6 w-full" onClick={handleJoinRoom} loading={loading} disabled={!pseudo || !roomId}>
            Rejoindre la partie
          </Button>
          {error && <div className="text-red-500 text-sm mt-2 text-center">{error}</div>}
        </div>
      </main>
    </div>
  );
} 