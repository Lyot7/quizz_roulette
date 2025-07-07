/**
 * Service de gestion des notifications push
 */

export interface NotificationData {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: any;
}

import type { INotificationService } from '@/interfaces/INotificationService';

class NotificationService implements INotificationService {
  private permission: NotificationPermission = 'default';

  constructor() {
    if (typeof window !== 'undefined') {
      this.permission = Notification.permission;
    }
  }

  /**
   * Demande la permission pour les notifications
   */
  async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      console.warn('Notifications non supportées par ce navigateur');
      return false;
    }

    if (this.permission === 'granted') {
      return true;
    }

    if (this.permission === 'denied') {
      console.warn('Permission de notifications refusée');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      this.permission = permission;
      return permission === 'granted';
    } catch (error) {
      console.error('Erreur lors de la demande de permission:', error);
      return false;
    }
  }

  /**
   * Vérifie si les notifications sont autorisées
   */
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  /**
   * Vérifie si la permission est accordée
   */
  isPermissionGranted(): boolean {
    return this.permission === 'granted';
  }

  /**
   * Méthode générique pour envoyer une notification - Interface INotificationService
   */
  async sendNotification(title: string, body: string, tag?: string): Promise<boolean> {
    if (!this.isSupported() || !this.isPermissionGranted()) {
      return false;
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: '/icons/favicon-for-public/web-app-manifest-192x192.png',
        badge: '/icons/favicon-for-public/web-app-manifest-192x192.png',
        tag: tag || 'roulette-russe',
        requireInteraction: true,
        silent: false,
        data: {
          timestamp: Date.now(),
          tag
        }
      });

      // Auto-close après 5 secondes sauf si requireInteraction est true
      if (!notification.requireInteraction) {
        setTimeout(() => {
          notification.close();
        }, 5000);
      }

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Envoie une notification immédiate (legacy method)
   */
  async sendNotificationLegacy(data: NotificationData): Promise<boolean> {
    return this.sendNotification(data.title, data.body, data.tag);
  }

  /**
   * Envoie une notification pour le début du jeu
   */
  async notifyGameStarted(): Promise<boolean> {
    return this.sendNotification(
      '🎮 Quiz Roulette Russe',
      'Le jeu commence ! Préparez-vous à répondre aux questions.',
      'game-started'
    );
  }

  /**
   * Envoie une notification d'élimination
   */
  async notifyElimination(): Promise<boolean> {
    return this.sendNotification(
      '💀 Éliminé !',
      'Vous avez été éliminé du jeu. Vous pouvez continuer à regarder la partie.',
      'player-eliminated'
    );
  }

  /**
   * Envoie une notification personnalisée
   */
  async notifyCustom(title: string, body: string, tag?: string): Promise<boolean> {
    return this.sendNotification(title, body, tag);
  }
}

// Instance singleton
export const notificationService = new NotificationService();

// Export global pour utilisation dans les hooks
if (typeof window !== 'undefined') {
  (window as any).notificationService = notificationService;
} 