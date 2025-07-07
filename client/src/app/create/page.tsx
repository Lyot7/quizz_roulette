"use client";
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { PlayerForm } from '@/components/PlayerForm';
import { useSocket } from '@/hooks/useSocket';
import { usePlayerForm } from '@/hooks/usePlayerForm';

export default function CreateGame() {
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

  const handleCreateRoom = () => {
    if (!isValid || !socket?.emit) {
      setError("Veuillez remplir tous les champs obligatoires");
      return;
    }
    
    setLoading(true);
    setError('');
    
    const player = createPlayerData();
    socket.emit('create_room', player, (roomId: string) => {
      setLoading(false);
      router.push(`/room/${roomId}`);
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4">
      <main className="w-full max-w-md flex flex-col items-center gap-8">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Créer une partie</h1>
        
        <PlayerForm
          pseudo={pseudo}
          setPseudo={setPseudo}
          photo={photo}
          setPhoto={setPhoto}
        />

        {error && (
          <div className="w-full text-red-600 text-sm text-center bg-red-50 border border-red-200 rounded p-2">
            {error}
          </div>
        )}

        <Button 
          data-testid="create-room-button"
          className="w-full" 
          onClick={handleCreateRoom} 
          loading={loading} 
          disabled={!isValid || !connected}
        >
          Créer la partie
        </Button>
      </main>
    </div>
  );
} 