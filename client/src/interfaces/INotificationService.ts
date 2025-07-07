/**
 * Interface pour les notifications - Open/Closed Principle
 */
export interface INotificationService {
  isSupported(): boolean;
  isPermissionGranted(): boolean;
  
  requestPermission(): Promise<boolean>;
  sendNotification(title: string, body: string, tag?: string): Promise<boolean>;
}

/**
 * Types de notifications du jeu - Strategy Pattern
 */
export interface GameNotificationStrategy {
  notifyGameStarted(): Promise<boolean>;
  notifyElimination(): Promise<boolean>;
  notifyMasterChanged(newMasterName: string): Promise<boolean>;
  notifyRoomClosed(): Promise<boolean>;
} 