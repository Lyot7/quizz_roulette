import React from 'react';
import { Button } from './Button';
import type { RoomSummary } from '@/types';
import { FiUsers, FiPlay, FiClock, FiArrowRight } from 'react-icons/fi';

interface RoomListProps {
  rooms: RoomSummary[];
  loading: boolean;
  onJoinRoom: (roomId: string) => void;
  canJoin: boolean;
  onJoinError: (message: string) => void;
}

export function RoomList({ rooms, loading, onJoinRoom, canJoin, onJoinError }: RoomListProps) {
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

  const handleJoinRoom = (roomId: string) => {
    if (canJoin) {
      onJoinRoom(roomId);
    } else {
      onJoinError("Veuillez d'abord saisir votre pseudo");
    }
  };

  if (loading) {
    return (
      <div className="text-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto"></div>
        <p className="text-neutral-600 mt-2 text-sm">Chargement des rooms...</p>
      </div>
    );
  }

  if (rooms.length === 0) {
    return (
      <div className="text-center py-4 border rounded-lg bg-neutral-50">
        <FiUsers className="text-2xl text-neutral-400 mx-auto mb-2" />
        <p className="text-neutral-600 text-sm">Aucune room disponible</p>
        <p className="text-xs text-neutral-500 mt-1">Créez une nouvelle room ou utilisez un code</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-48 overflow-y-auto">
      {rooms.map((room) => (
        <div
          key={room.id}
          className="flex items-center justify-between p-3 border rounded-lg hover:bg-neutral-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            {getStatusIcon(room.status)}
            <div>
              <p className="font-medium text-neutral-900">Room {room.id}</p>
              <p className="text-xs text-neutral-600">
                {getStatusText(room.status)} • {room.players}/{room.maxPlayers} joueurs
              </p>
            </div>
          </div>
          {room.status === 'waiting' && (
            <Button
              onClick={() => handleJoinRoom(room.id)}
              disabled={!canJoin}
              className="text-xs px-3 py-1"
            >
              <FiArrowRight className="mr-1" />
              Rejoindre
            </Button>
          )}
        </div>
      ))}
    </div>
  );
} 