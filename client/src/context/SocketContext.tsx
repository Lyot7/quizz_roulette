"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { SOCKET_URL } from "../config/env";
import type { ClientToServerEvents, ServerToClientEvents } from "../../../types/socket";

interface SocketContextType {
  socket: Socket<ServerToClientEvents, ClientToServerEvents> | null;
  connected: boolean;
  connecting: boolean;
  error: string | null;
}

const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket<ServerToClientEvents, ClientToServerEvents> | null>(null);

  useEffect(() => {
    // Only run on client
    if (!socketRef.current) {
      setConnecting(true);
      setError(null);
      
      socketRef.current = io(SOCKET_URL, {
        autoConnect: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 10000,
        transports: ['polling', 'websocket'],
        forceNew: true,
        upgrade: true,
      });
    }
    const socket = socketRef.current;

    const handleConnect = () => {
      setConnected(true);
      setConnecting(false);
      setError(null);
      console.log('Socket connected successfully');
    };

    const handleDisconnect = (reason: string) => {
      setConnected(false);
      setConnecting(false);
      console.log('Socket disconnected:', reason);
      
      // Afficher une erreur seulement si ce n'est pas une déconnexion volontaire
      if (reason !== 'io client disconnect') {
        setError(`Connexion perdue: ${reason}`);
      }
    };

    const handleConnectError = (error: Error) => {
      setConnecting(false);
      setError(`Erreur de connexion: ${error.message}`);
      console.error('Socket connection error:', error);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, connected, connecting, error }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocketContext() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within a SocketProvider');
  }
  return context;
} 