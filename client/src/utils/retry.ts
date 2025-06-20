interface RetryOptions {
  maxAttempts?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffFactor?: number;
  retryableErrors?: Array<string | RegExp>;
  onRetry?: (error: Error, attempt: number) => void;
}

const defaultOptions: Required<RetryOptions> = {
  maxAttempts: 3,
  initialDelay: 1000,
  maxDelay: 10000,
  backoffFactor: 2,
  retryableErrors: [
    'Socket not connected',
    'Request timed out',
    'Network error',
    /^connect ECONNREFUSED/,
    /^timeout/,
  ],
  onRetry: () => {},
};

/**
 * Vérifie si une erreur est retryable selon les critères définis
 */
function isRetryableError(error: Error, retryableErrors: Array<string | RegExp>): boolean {
  return retryableErrors.some(pattern => {
    if (typeof pattern === 'string') {
      return error.message.includes(pattern);
    }
    return pattern.test(error.message);
  });
}

/**
 * Calcule le délai pour la prochaine tentative avec backoff exponentiel
 */
function calculateDelay(attempt: number, options: Required<RetryOptions>): number {
  const delay = Math.min(
    options.initialDelay * Math.pow(options.backoffFactor, attempt - 1),
    options.maxDelay
  );
  // Ajoute un peu de "jitter" pour éviter que tous les clients retentent en même temps
  return delay + Math.random() * 1000;
}

/**
 * Exécute une fonction avec retry automatique en cas d'échec
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const finalOptions = { ...defaultOptions, ...options };
  let lastError: Error;
  
  for (let attempt = 1; attempt <= finalOptions.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      const isRetryable = isRetryableError(lastError, finalOptions.retryableErrors);
      const hasAttemptsLeft = attempt < finalOptions.maxAttempts;
      
      if (!isRetryable || !hasAttemptsLeft) {
        throw lastError;
      }
      
      const delay = calculateDelay(attempt, finalOptions);
      finalOptions.onRetry(lastError, attempt);
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}

/**
 * Crée une version avec retry d'une fonction
 */
export function createRetryable<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options: RetryOptions = {}
): T {
  return ((...args: Parameters<T>): ReturnType<T> => {
    return withRetry(() => fn(...args), options) as ReturnType<T>;
  }) as unknown as T;
} 