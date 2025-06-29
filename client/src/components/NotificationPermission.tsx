"use client";

import { useState } from 'react';
import { useNotifications } from '@/hooks/useNotifications';
import { Button } from './Button';

interface NotificationPermissionProps {
  onPermissionGranted?: () => void;
  className?: string;
}

export function NotificationPermission({ onPermissionGranted, className = '' }: NotificationPermissionProps) {
  const { isSupported, isPermissionGranted, requestPermission } = useNotifications();
  const [isRequesting, setIsRequesting] = useState(false);

  const handleRequestPermission = async () => {
    if (!isSupported) return;
    
    setIsRequesting(true);
    try {
      const granted = await requestPermission();
      if (granted && onPermissionGranted) {
        onPermissionGranted();
      }
    } catch (error) {
      console.error('Erreur lors de la demande de permission:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  // Ne pas afficher si les notifications ne sont pas supportées
  if (!isSupported) {
    return null;
  }

  // Ne pas afficher si la permission est déjà accordée
  if (isPermissionGranted) {
    return null;
  }

  return (
    <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 ${className}`}>
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-blue-900">
            Activer les notifications
          </h3>
          <p className="text-sm text-blue-700 mt-1">
            Recevez des notifications quand le jeu commence ou quand vous êtes éliminé.
          </p>
        </div>
        <div className="flex-shrink-0">
          <Button
            onClick={handleRequestPermission}
            disabled={isRequesting}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1.5"
          >
            {isRequesting ? 'Demande...' : 'Activer'}
          </Button>
        </div>
      </div>
    </div>
  );
} 