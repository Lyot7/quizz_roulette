/**
 * Service de mesures anti-triche pour l'application
 */
class AntiCheatService {
  private readonly MIN_RESPONSE_TIME = 500; // Temps minimum de réponse en millisecondes
  private readonly MIN_ROULETTE_TIME = 300; // Temps minimum entre choix de roulette

  /**
   * Désactive les outils de développement côté client
   */
  disableDevTools(): void | (() => void) {
    if (typeof window === 'undefined') return;

    // Désactiver F12, Ctrl+Shift+I, Ctrl+U
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'F12' || 
          (e.ctrlKey && e.shiftKey && e.key === 'I') ||
          (e.ctrlKey && e.key === 'u')) {
        e.preventDefault();
        return false;
      }
    };

    // Désactiver le clic droit
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    // Désactiver la sélection de texte
    const handleSelectStart = (e: Event) => {
      e.preventDefault();
      return false;
    };

    // Désactiver le copier-coller
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      return false;
    };

    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('copy', handleCopy);

    // Retourner une fonction de nettoyage
    return () => {
      document.removeEventListener('keydown', handleKeydown);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('copy', handleCopy);
    };
  }

  /**
   * Empêche l'inspection des questions dans la console
   */
  preventQuestionInspection(): void {
    if (typeof window === 'undefined') return;

    // Masquer les questions dans la console en filtrant les logs
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;

    const filterQuestionLogs = (args: any[]) => {
      const message = args.join(' ');
      return message.toLowerCase().includes('question');
    };

    console.log = (...args) => {
      if (!filterQuestionLogs(args)) {
        originalLog.apply(console, args);
      }
    };

    console.warn = (...args) => {
      if (!filterQuestionLogs(args)) {
        originalWarn.apply(console, args);
      }
    };

    console.error = (...args) => {
      if (!filterQuestionLogs(args)) {
        originalError.apply(console, args);
      }
    };
  }

  /**
   * Valide le temps de réponse pour détecter les réponses trop rapides
   */
  validateResponseTime(startTime: number): boolean {
    const responseTime = Date.now() - startTime;
    return responseTime >= this.MIN_RESPONSE_TIME;
  }

  /**
   * Valide le temps entre les choix de roulette
   */
  validateRouletteTime(lastRouletteTime: number): boolean {
    const timeDiff = Date.now() - lastRouletteTime;
    return timeDiff >= this.MIN_ROULETTE_TIME;
  }

  /**
   * Valide le format des réponses
   */
  validateAnswerFormat(answers: string[]): boolean {
    if (!Array.isArray(answers) || answers.length === 0) {
      return false;
    }
    
    // Vérifier que tous les éléments sont des strings représentant des nombres
    return answers.every(answer => {
      const num = parseInt(answer, 10);
      return !isNaN(num) && num >= 0;
    });
  }

  /**
   * Détecte les comportements suspects (sélection de toutes les réponses)
   */
  detectSuspiciousBehavior(selectedAnswers: string[], totalAnswers: number): boolean {
    return selectedAnswers.length === totalAnswers;
  }
}

// Instance singleton
export const antiCheatService = new AntiCheatService(); 