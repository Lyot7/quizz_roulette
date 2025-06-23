"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { WebcamCapture } from '@/components/WebcamCapture';
import { useSocketContext } from '@/context/SocketContext';
import type { CreatePlayerData, RoomSummary } from '@/types';
import { FiUsers, FiPlay, FiClock, FiHash, FiArrowRight } from 'react-icons/fi';

export default function JoinGame() {
  const [roomId, setRoomId] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [availableRooms, setAvailableRooms] = useState<RoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const { socket, connected } = useSocketContext();
  const router = useRouter();

  // Récupérer la liste des rooms disponibles
  useEffect(() => {
    if (!socket || !connected) return;

    const fetchRooms = () => {
      setLoadingRooms(true);
      socket.emit('get_available_rooms', (rooms: RoomSummary[]) => {
        console.log('[Join] Received rooms:', rooms);
        setAvailableRooms(rooms || []);
        setLoadingRooms(false);
      });
    };

    // Écouter les mises à jour de la liste des rooms
    socket.on('available_rooms_update', (rooms: RoomSummary[]) => {
      console.log('[Join] Rooms update received:', rooms);
      setAvailableRooms(rooms || []);
      setLoadingRooms(false);
    });

    // Récupérer la liste initiale
    fetchRooms();

    return () => {
      socket.off('available_rooms_update');
    };
  }, [socket, connected]);

  const handleJoinRoom = (selectedRoomId?: string) => {
    const targetRoomId = selectedRoomId || roomId;
    console.log('[Join] handleJoinRoom called', { pseudo, roomId: targetRoomId, socket });
    if (!pseudo || !targetRoomId || !socket) {
      console.log('[Join] Missing field', { pseudo, roomId: targetRoomId, socket });
      setError("Veuillez remplir tous les champs obligatoires");
      return;
    }
    setLoading(true);
    setError('');
    const player: CreatePlayerData = {
      name: pseudo,
      photoUrl: photo || undefined,
    };
    console.log('[Join] Emitting join_room', { roomId: targetRoomId, player });
    socket.emit('join_room', targetRoomId, player, (success: boolean) => {
      setLoading(false);
      console.log('[Join] join_room callback', { success });
      if (success) {
        router.push(`/room/${targetRoomId}`);
      } else {
        setError("Impossible de rejoindre la room (ID incorrect ou room pleine)");
      }
    });
  };

  const getStatusIcon = (status: RoomSummary['status']) => {
    switch (status) {
      case 'waiting':
        return <FiClock className="text-yellow-500" />;
      case 'playing':
        return <FiPlay className="text-green-500" />;
      case 'finished':
        return <FiUsers className="text-gray-500" />;
      default:
        return <FiUsers className="text-gray-500" />;
    }
  };

  const getStatusText = (status: RoomSummary['status']) => {
    switch (status) {
      case 'waiting':
        return 'En attente';
      case 'playing':
        return 'En cours';
      case 'finished':
        return 'Terminée';
      default:
        return 'Inconnu';
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-50 px-4 py-8">
      <main className="w-full max-w-2xl flex flex-col items-center gap-6">
        <h1 className="text-3xl font-bold text-neutral-900 text-center">Rejoindre une partie</h1>
        
        <div className="w-full bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-neutral-900 mb-4">Vos informations</h2>
          <div className="flex flex-col gap-4">
            <label className="font-medium text-neutral-700">Pseudo *</label>
            <input
              data-testid="pseudo-input"
              className="border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={pseudo}
              onChange={e => setPseudo(e.target.value)}
              placeholder="Votre pseudo"
              maxLength={20}
              required
            />
            <label className="font-medium text-neutral-700 mt-4">Photo de profil (optionnel)</label>
            <WebcamCapture onCapture={setPhoto} onSkip={() => setPhoto(null)} />
          </div>
        </div>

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
                disabled={!pseudo || !roomId || !socket || !connected}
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
            
            {loadingRooms ? (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
                <p className="text-neutral-600 mt-2 text-sm">Chargement des rooms...</p>
              </div>
            ) : availableRooms.length === 0 ? (
              <div className="text-center py-4 border rounded-lg bg-neutral-50">
                <FiUsers className="text-2xl text-neutral-400 mx-auto mb-2" />
                <p className="text-neutral-600 text-sm">Aucune room disponible</p>
                <p className="text-xs text-neutral-500 mt-1">Créez une nouvelle room ou utilisez un code</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {availableRooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-neutral-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {getStatusIcon(room.status)}
                      <div>
                        <p className="font-medium text-neutral-900">Room {room.id}</p>
                        <p className="text-xs text-neutral-600">{getStatusText(room.status)} • {room.players}/{room.maxPlayers} joueurs</p>
                      </div>
                    </div>
                    {room.status === 'waiting' && (
                      <Button
                        onClick={() => {
                          if (pseudo) {
                            handleJoinRoom(room.id);
                          } else {
                            setError("Veuillez d'abord saisir votre pseudo");
                          }
                        }}
                        disabled={!pseudo || loading}
                        className="text-xs px-3 py-1"
                      >
                        <FiArrowRight className="mr-1" />
                        Rejoindre
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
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