import { useState, useEffect, useCallback } from 'react';
import { notificationService } from '@/utils/notifications';

export interface UseNotificationsReturn {
  isSupported: boolean;
  isPermissionGranted: boolean;
  requestPermission: () => Promise<boolean>;
  notifyGameStarted: () => Promise<boolean>;
  notifyElimination: () => Promise<boolean>;
  notifyCustom: (title: string, body: string, tag?: string) => Promise<boolean>;
}

export function useNotifications(): UseNotificationsReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);

  useEffect(() => {
    setIsSupported(notificationService.isSupported());
    setIsPermissionGranted(notificationService.isPermissionGranted());
  }, []);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const granted = await notificationService.requestPermission();
    setIsPermissionGranted(granted);
    return granted;
  }, []);

  const notifyGameStarted = useCallback(async (): Promise<boolean> => {
    return notificationService.notifyGameStarted();
  }, []);

  const notifyElimination = useCallback(async (): Promise<boolean> => {
    return notificationService.notifyElimination();
  }, []);

  const notifyCustom = useCallback(async (title: string, body: string, tag?: string): Promise<boolean> => {
    return notificationService.notifyCustom(title, body, tag);
  }, []);

  return {
    isSupported,
    isPermissionGranted,
    requestPermission,
    notifyGameStarted,
    notifyElimination,
    notifyCustom,
  };
} 