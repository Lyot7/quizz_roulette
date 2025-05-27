import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = io("http://localhost:4000");
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // Helper to fetch open rooms
  const fetchOpenRooms = (): Promise<{ id: string, players: number }[]> => {
    return new Promise((resolve) => {
      socketRef.current?.emit('list_open_rooms', (rooms: { id: string, players: number }[]) => {
        resolve(rooms);
      });
    });
  };

  return { socket: socketRef.current, fetchOpenRooms };
} 