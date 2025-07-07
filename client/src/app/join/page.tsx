"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { PlayerForm } from '@/components/PlayerForm';
import { RoomList } from '@/components/RoomList';
import { useSocket } from '@/hooks/useSocket';
import { usePlayerForm } from '@/hooks/usePlayerForm';
import { useAvailableRooms } from '@/hooks/useAvailableRooms';
import { FiArrowRight } from 'react-icons/fi';

export default function JoinGame() {
  const [roomId, setRoomId] = useState('');
  const { socket, connected } = useSocket();
  const router = useRouter();
  
  const {
    pseudo,
    setPseudo,
    photo,
    setPhoto,
    loading,
    setLoading,
    error,
    setError,
    createPlayerData,
    isValid
  } = usePlayerForm();

  const { availableRooms, loadingRooms } = useAvailableRooms(socket, connected);

  const handleJoinRoom = (targetRoomId?: string) => {
    const roomToJoin = targetRoomId || roomId;
    
    if (!isValid || !roomToJoin || !socket?.emit) {
      setError("Veuillez remplir tous les champs obligatoires");
      return;
    }
    
    setLoading(true);
    setError('');
    
    const player = createPlayerData();
    socket.emit('join_room', roomToJoin, player, (success: boolean) => {
      setLoading(false);
      if (success) {
        router.push(`/room/${roomToJoin}`);
      } else {
        setError("Impossible de rejoindre la room (ID incorrect ou room pleine)");
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4 py-8">
      <main className="w-full max-w-2xl flex flex-col items-center gap-6">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Rejoindre une partie</h1>
        
        <PlayerForm
          pseudo={pseudo}
          setPseudo={setPseudo}
          photo={photo}
          setPhoto={setPhoto}
        />

        <div className="w-full bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-neutral-900 mb-4">Rejoindre une room</h2>
          
          {/* Option 1: Entrer un code */}
          <div className="mb-6">
            <label className="font-medium text-neutral-700 mb-2 block">Option 1: Entrer un code de room</label>
            <div className="flex gap-2">
              <input
                data-testid="room-id-input"
                className="flex-1 border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
                value={roomId}
                onChange={e => setRoomId(e.target.value)}
                placeholder="Ex: 4F7A2B"
                maxLength={8}
              />
              <Button 
                data-testid="join-room-button"
                onClick={() => handleJoinRoom()} 
                loading={loading} 
                disabled={!isValid || !roomId || !connected}
                className="px-6"
              >
                <FiArrowRight className="mr-2" />
                Rejoindre
              </Button>
            </div>
          </div>

          {/* Option 2: Choisir une room */}
          <div>
            <label className="font-medium text-neutral-700 mb-2 block">Option 2: Choisir une room disponible</label>
            <RoomList
              rooms={availableRooms}
              loading={loadingRooms}
              onJoinRoom={handleJoinRoom}
              canJoin={isValid}
              onJoinError={setError}
            />
          </div>
        </div>

        {error && (
          <div className="w-full bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm text-center">{error}</p>
          </div>
        )}
      </main>
    </div>
  );
} 