import { useState, useEffect } from 'react';
import type { RoomSummary } from '@/types';
import type { Socket } from 'socket.io-client';
import type { ServerToClientEvents, ClientToServerEvents } from '@/types';

interface UseAvailableRoomsReturn {
  availableRooms: RoomSummary[];
  loadingRooms: boolean;
}

export function useAvailableRooms(
  socket: Socket<ServerToClientEvents, ClientToServerEvents> | null,
  connected: boolean
): UseAvailableRoomsReturn {
  const [availableRooms, setAvailableRooms] = useState<RoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    if (!socket || !connected) return;

    const fetchRooms = () => {
      setLoadingRooms(true);
      socket.emit('get_available_rooms', (rooms: RoomSummary[]) => {
        setAvailableRooms(rooms || []);
        setLoadingRooms(false);
      });
    };

    // Listen for room updates
    const handleRoomsUpdate = (rooms: RoomSummary[]) => {
      setAvailableRooms(rooms || []);
      setLoadingRooms(false);
    };

    socket.on('available_rooms_update', handleRoomsUpdate);

    // Fetch initial list
    fetchRooms();

    return () => {
      socket.off('available_rooms_update', handleRoomsUpdate);
    };
  }, [socket, connected]);

  return {
    availableRooms,
    loadingRooms,
  };
} 