import { useState, useEffect, useCallback } from 'react';
import socketClient from '../websocket/client';
import { EVENTS } from '../../constants/game';

type SocketHandler = {
  event: string;
  handler: (data: any) => void;
};

interface UseSocketProps {
  url?: string;
  handlers?: SocketHandler[];
  autoConnect?: boolean;
}

export function useSocket({
  url,
  handlers = [],
  autoConnect = false
}: UseSocketProps = {}) {
  const [isConnected, setIsConnected] = useState(false);

  // Handle connection status
  useEffect(() => {
    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socketClient.on(EVENTS.CONNECT, onConnect);
    socketClient.on(EVENTS.DISCONNECT, onDisconnect);

    return () => {
      socketClient.off(EVENTS.CONNECT, onConnect);
      socketClient.off(EVENTS.DISCONNECT, onDisconnect);
    };
  }, []);

  // Register event handlers
  useEffect(() => {
    if (handlers.length === 0) return;

    // Register all handlers
    handlers.forEach(({ event, handler }) => {
      socketClient.on(event, handler);
    });

    // Cleanup on unmount
    return () => {
      handlers.forEach(({ event, handler }) => {
        socketClient.off(event, handler);
      });
    };
  }, [handlers]);

  // Auto connect if URL is provided and autoConnect is true
  useEffect(() => {
    if (url && autoConnect && !isConnected) {
      socketClient.connect(url);
    }
    
    return () => {
      if (autoConnect) {
        socketClient.disconnect();
      }
    };
  }, [url, autoConnect, isConnected]);

  const connect = useCallback((socketUrl?: string) => {
    socketClient.connect(socketUrl || url || '');
  }, [url]);

  const disconnect = useCallback(() => {
    socketClient.disconnect();
  }, []);

  const send = useCallback((event: string, data?: any) => {
    socketClient.send(event, data);
  }, []);

  return { isConnected, connect, disconnect, send };
} 