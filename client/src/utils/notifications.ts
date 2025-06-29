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

class NotificationService {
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
   * Envoie une notification immédiate
   */
  async sendNotification(data: NotificationData): Promise<boolean> {
    if (!this.isSupported() || !this.isPermissionGranted()) {
      return false;
    }

    try {
      const notification = new Notification(data.title, {
        body: data.body,
        icon: data.icon || '/icons/favicon-for-public/web-app-manifest-192x192.png',
        badge: data.badge || '/icons/favicon-for-public/web-app-manifest-192x192.png',
        tag: data.tag,
        data: data.data,
        requireInteraction: false,
        silent: false,
      });

      // Auto-fermeture après 5 secondes
      setTimeout(() => {
        notification.close();
      }, 5000);

      return true;
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la notification:', error);
      return false;
    }
  }

  /**
   * Envoie une notification pour le début du jeu
   */
  async notifyGameStarted(): Promise<boolean> {
    return this.sendNotification({
      title: '🎮 Quiz Roulette Russe',
      body: 'Le jeu commence ! Préparez-vous à répondre aux questions.',
      tag: 'game-started',
    });
  }

  /**
   * Envoie une notification d'élimination
   */
  async notifyElimination(): Promise<boolean> {
    return this.sendNotification({
      title: '💀 Éliminé !',
      body: 'Vous avez été éliminé du jeu. Vous pouvez continuer à regarder la partie.',
      tag: 'player-eliminated',
    });
  }

  /**
   * Envoie une notification personnalisée
   */
  async notifyCustom(title: string, body: string, tag?: string): Promise<boolean> {
    return this.sendNotification({
      title,
      body,
      tag,
    });
  }
}

// Instance singleton
export const notificationService = new NotificationService(); 