import { useSocketContext } from "@/context/SocketContext";

export function useSocket() {
  const { socket, connected } = useSocketContext();

  // Helper to fetch open rooms
  const fetchOpenRooms = (): Promise<{ id: string, players: number }[]> => {
    return new Promise((resolve) => {
      socket?.emit('list_open_rooms', (rooms: { id: string, players: number }[]) => {
        resolve(rooms);
      });
    });
  };

  return { socket, connected, fetchOpenRooms };
} 