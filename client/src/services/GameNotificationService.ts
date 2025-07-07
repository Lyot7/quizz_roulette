import type { INotificationService, GameNotificationStrategy } from '@/interfaces/INotificationService';

/**
 * Stratégie de notifications pour le jeu - Strategy Pattern (Open/Closed Principle)
 * Responsabilité unique : définir les notifications spécifiques au jeu
 */
export class GameNotificationService implements GameNotificationStrategy {
  constructor(private notificationService: INotificationService) {}

  async notifyGameStarted(): Promise<boolean> {
    return this.notificationService.sendNotification(
      '🎯 Partie commencée !',
      'La première question est disponible. Bonne chance !',
      'game-started'
    );
  }

  async notifyElimination(): Promise<boolean> {
    return this.notificationService.sendNotification(
      '💀 Éliminé !',
      'Vous avez été éliminé de la partie. Merci d\'avoir joué !',
      'player-eliminated'
    );
  }

  async notifyMasterChanged(newMasterName: string): Promise<boolean> {
    return this.notificationService.sendNotification(
      '👑 Nouveau Maître de Jeu',
      `${newMasterName} est maintenant le maître de jeu.`,
      'master-changed'
    );
  }

  async notifyRoomClosed(): Promise<boolean> {
    return this.notificationService.sendNotification(
      '🚪 Salle fermée',
      'La salle de jeu a été fermée. Vous allez être redirigé.',
      'room-closed'
    );
  }
} 