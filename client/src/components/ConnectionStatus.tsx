"use client";

import { useSocketContext } from '@/context/SocketContext';
import { FiWifi, FiWifiOff, FiLoader } from 'react-icons/fi';

export default function ConnectionStatus() {
  const { connected, connecting, error } = useSocketContext();

  if (connecting) {
    return (
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-yellow-100 border border-yellow-400 text-yellow-800 px-3 py-2 rounded-lg shadow-lg">
        <FiLoader className="animate-spin" />
        <span className="text-sm font-medium">Connexion en cours...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-red-100 border border-red-400 text-red-800 px-3 py-2 rounded-lg shadow-lg">
        <FiWifiOff />
        <span className="text-sm font-medium">{error}</span>
      </div>
    );
  }

  if (!connected) {
    return (
      <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-orange-100 border border-orange-400 text-orange-800 px-3 py-2 rounded-lg shadow-lg">
        <FiWifiOff />
        <span className="text-sm font-medium">Déconnecté</span>
      </div>
    );
  }

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-green-100 border border-green-400 text-green-800 px-3 py-2 rounded-lg shadow-lg">
      <FiWifi />
      <span className="text-sm font-medium">Connecté</span>
    </div>
  );
} 