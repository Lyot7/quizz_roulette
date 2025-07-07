import { useSocketContext } from '../context/SocketContext';

export function useSocket() {
  const context = useSocketContext();
  
  return {
    socket: context.socket,
    connected: context.connected,
    connecting: context.connecting,
    error: context.error
  };
} 