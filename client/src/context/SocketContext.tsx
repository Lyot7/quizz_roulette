"use client";

import React, { createContext, useContext, useEffect, useMemo } from "react";
import { io, Socket } from "socket.io-client";
import { SOCKET_URL } from "../config/env";
import type { ClientToServerEvents, ServerToClientEvents } from "../../../types/socket";

interface SocketContextType {
  socket: Socket<ServerToClientEvents, ClientToServerEvents>;
}

const SocketContext = createContext<SocketContextType | null>(null);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const socket = useMemo(() => {
    const socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    return socket;
  }, []);

  useEffect(() => {
    const handleConnect = () => {
      console.log('🔌 Socket connected');
    };

    const handleDisconnect = (reason: string) => {
      console.log('🔌 Socket disconnected:', reason);
    };

    const handleError = (error: Error) => {
      console.error('🔌 Socket error:', error);
    };

    const handleConnectError = (error: Error) => {
      console.error('🔌 Socket connection error:', error);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('error', handleError);
    socket.on('connect_error', handleConnectError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('error', handleError);
      socket.off('connect_error', handleConnectError);
      socket.disconnect();
    };
  }, [socket]);

  return (
    <SocketContext.Provider value={{ socket }}>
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