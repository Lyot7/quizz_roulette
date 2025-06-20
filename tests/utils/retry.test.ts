import { withRetry, createRetryable } from '../../client/src/utils/retry';

describe('Retry System', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('withRetry', () => {
    it('should succeed on first attempt if no error', async () => {
      const fn = jest.fn().mockResolvedValue('success');
      const result = await withRetry(fn);
      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on retryable error', async () => {
      const fn = jest.fn()
        .mockRejectedValueOnce(new Error('Socket not connected'))
        .mockResolvedValueOnce('success');

      const onRetry = jest.fn();
      const promise = withRetry(fn, { onRetry });

      // Avance le temps pour déclencher les retries
      jest.runAllTimers();
      const result = await promise;

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(2);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('should respect maxAttempts', async () => {
      const error = new Error('Socket not connected');
      const fn = jest.fn().mockRejectedValue(error);
      const onRetry = jest.fn();

      const promise = withRetry(fn, { maxAttempts: 3, onRetry });

      // Avance le temps pour déclencher tous les retries
      jest.runAllTimers();

      await expect(promise).rejects.toThrow(error);
      expect(fn).toHaveBeenCalledTimes(3);
      expect(onRetry).toHaveBeenCalledTimes(2);
    });

    it('should not retry on non-retryable error', async () => {
      const error = new Error('Invalid input');
      const fn = jest.fn().mockRejectedValue(error);
      const onRetry = jest.fn();

      await expect(withRetry(fn, { onRetry })).rejects.toThrow(error);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(onRetry).not.toHaveBeenCalled();
    });

    it('should use exponential backoff', async () => {
      const fn = jest.fn()
        .mockRejectedValue(new Error('Socket not connected'));
      const onRetry = jest.fn();

      const promise = withRetry(fn, {
        maxAttempts: 3,
        initialDelay: 1000,
        backoffFactor: 2,
        onRetry,
      });

      // Vérifie les délais entre les tentatives
      jest.advanceTimersByTime(999);
      expect(fn).toHaveBeenCalledTimes(1);

      jest.advanceTimersByTime(1);
      expect(fn).toHaveBeenCalledTimes(2);

      jest.advanceTimersByTime(1999);
      expect(fn).toHaveBeenCalledTimes(2);

      jest.advanceTimersByTime(1);
      expect(fn).toHaveBeenCalledTimes(3);

      await expect(promise).rejects.toThrow();
    });
  });

  describe('createRetryable', () => {
    it('should create a retryable version of a function', async () => {
      const fn = jest.fn().mockRejectedValueOnce(new Error('Socket not connected'))
        .mockResolvedValueOnce('success');

      const retryableFn = createRetryable(fn, {
        maxAttempts: 2,
        initialDelay: 1000,
      });

      const promise = retryableFn('test');
      jest.runAllTimers();
      const result = await promise;

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(2);
      expect(fn).toHaveBeenCalledWith('test');
    });

    it('should preserve the original function signature', async () => {
      interface TestParams {
        id: string;
        value: number;
      }

      const fn = (params: TestParams) => Promise.resolve(params.value * 2);
      const retryableFn = createRetryable(fn);

      const result = await retryableFn({ id: 'test', value: 21 });
      expect(result).toBe(42);
    });
  });
}); 