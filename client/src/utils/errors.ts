// Codes d'erreur spécifiques à l'application
export enum ErrorCode {
  // Erreurs de connexion
  SOCKET_CONNECTION_FAILED = 'SOCKET_CONNECTION_FAILED',
  SOCKET_DISCONNECTED = 'SOCKET_DISCONNECTED',
  SOCKET_TIMEOUT = 'SOCKET_TIMEOUT',
  
  // Erreurs de room
  ROOM_NOT_FOUND = 'ROOM_NOT_FOUND',
  ROOM_FULL = 'ROOM_FULL',
  ROOM_CLOSED = 'ROOM_CLOSED',
  ROOM_ALREADY_STARTED = 'ROOM_ALREADY_STARTED',
  
  // Erreurs de joueur
  PLAYER_NOT_FOUND = 'PLAYER_NOT_FOUND',
  PLAYER_ALREADY_EXISTS = 'PLAYER_ALREADY_EXISTS',
  PLAYER_NOT_READY = 'PLAYER_NOT_READY',
  PLAYER_ELIMINATED = 'PLAYER_ELIMINATED',
  
  // Erreurs de jeu
  GAME_ALREADY_STARTED = 'GAME_ALREADY_STARTED',
  GAME_NOT_STARTED = 'GAME_NOT_STARTED',
  INVALID_ANSWER = 'INVALID_ANSWER',
  INVALID_TARGET = 'INVALID_TARGET',
  
  // Erreurs génériques
  NETWORK_ERROR = 'NETWORK_ERROR',
  INVALID_INPUT = 'INVALID_INPUT',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

// Interface pour les métadonnées d'erreur
export interface ErrorMetadata {
  timestamp: number;
  requestId?: string;
  userId?: string;
  roomId?: string;
  retryAttempt?: number;
  [key: string]: any;
}

// Classe de base pour les erreurs de l'application
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly metadata: ErrorMetadata;
  readonly isRetryable: boolean;
  readonly originalError?: Error;

  constructor(
    code: ErrorCode,
    message: string,
    metadata: Partial<ErrorMetadata> = {},
    isRetryable = false,
    originalError?: Error
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.metadata = {
      timestamp: Date.now(),
      ...metadata
    };
    this.isRetryable = isRetryable;
    this.originalError = originalError;

    // Nécessaire pour que instanceof fonctionne correctement
    Object.setPrototypeOf(this, AppError.prototype);
  }

  // Méthode pour logger l'erreur de manière structurée
  logError(): void {
    console.error({
      name: this.name,
      code: this.code,
      message: this.message,
      metadata: this.metadata,
      stack: this.stack,
      originalError: this.originalError
    });
  }

  // Méthode pour formater l'erreur pour l'utilisateur
  toUserMessage(): string {
    return this.getUserFriendlyMessage(this.code, this.message);
  }

  // Méthode pour obtenir un message utilisateur selon le code d'erreur
  private getUserFriendlyMessage(code: ErrorCode, technicalMessage: string): string {
    const messages: Record<ErrorCode, string> = {
      [ErrorCode.SOCKET_CONNECTION_FAILED]: 'Impossible de se connecter au serveur. Veuillez vérifier votre connexion.',
      [ErrorCode.SOCKET_DISCONNECTED]: 'La connexion au serveur a été perdue. Tentative de reconnexion...',
      [ErrorCode.SOCKET_TIMEOUT]: 'Le serveur met trop de temps à répondre. Veuillez réessayer.',
      [ErrorCode.ROOM_NOT_FOUND]: 'La salle de jeu demandée n\'existe pas.',
      [ErrorCode.ROOM_FULL]: 'Cette salle est complète.',
      [ErrorCode.ROOM_CLOSED]: 'Cette salle a été fermée.',
      [ErrorCode.ROOM_ALREADY_STARTED]: 'La partie a déjà commencé.',
      [ErrorCode.PLAYER_NOT_FOUND]: 'Joueur non trouvé.',
      [ErrorCode.PLAYER_ALREADY_EXISTS]: 'Ce nom de joueur est déjà utilisé.',
      [ErrorCode.PLAYER_NOT_READY]: 'Tous les joueurs ne sont pas prêts.',
      [ErrorCode.PLAYER_ELIMINATED]: 'Vous avez été éliminé de la partie.',
      [ErrorCode.GAME_ALREADY_STARTED]: 'La partie a déjà commencé.',
      [ErrorCode.GAME_NOT_STARTED]: 'La partie n\'a pas encore commencé.',
      [ErrorCode.INVALID_ANSWER]: 'Réponse invalide.',
      [ErrorCode.INVALID_TARGET]: 'Cible invalide.',
      [ErrorCode.NETWORK_ERROR]: 'Problème de connexion réseau.',
      [ErrorCode.INVALID_INPUT]: 'Données invalides.',
      [ErrorCode.UNKNOWN_ERROR]: 'Une erreur inattendue est survenue.'
    };

    return messages[code] || technicalMessage;
  }
}

// Fonction utilitaire pour créer des erreurs spécifiques
export function createError(
  code: ErrorCode,
  message?: string,
  metadata?: Partial<ErrorMetadata>,
  originalError?: Error
): AppError {
  const isRetryable = [
    ErrorCode.SOCKET_CONNECTION_FAILED,
    ErrorCode.SOCKET_DISCONNECTED,
    ErrorCode.SOCKET_TIMEOUT,
    ErrorCode.NETWORK_ERROR
  ].includes(code);

  return new AppError(
    code,
    message || code,
    metadata,
    isRetryable,
    originalError
  );
}

// Fonction pour convertir une erreur quelconque en AppError
export function toAppError(error: unknown, defaultCode = ErrorCode.UNKNOWN_ERROR): AppError {
  if (error instanceof AppError) {
    return error;
  }

  const message = error instanceof Error ? error.message : String(error);
  return createError(defaultCode, message, {}, error instanceof Error ? error : undefined);
}

// Hook pour la gestion globale des erreurs
export function useErrorHandler() {
  return {
    handleError: (error: unknown) => {
      const appError = toAppError(error);
      appError.logError();
      return appError.toUserMessage();
    }
  };
} 