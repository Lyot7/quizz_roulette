import { useContext } from 'react';
import { useSocketContext } from '../context/SocketContext';

export function useSocket() {
  const context = useSocketContext();
  
  return {
    socket: context.socket,
    connected: context.socket?.connected || false
  };
} 