/**
 * Service de gestion du timer - Single Responsibility Principle
 * Responsabilité unique : gestion du timer des questions
 */
export interface ITimerService {
  readonly timeRemaining: number;
  readonly isRunning: boolean;
  
  start(duration: number, onTick?: (time: number) => void, onEnd?: () => void): void;
  stop(): void;
  reset(): void;
}

export class TimerService implements ITimerService {
  private _timeRemaining: number = 0;
  private _isRunning: boolean = false;
  private _interval: NodeJS.Timeout | null = null;
  private _onTick?: (time: number) => void;
  private _onEnd?: () => void;

  get timeRemaining(): number {
    return this._timeRemaining;
  }

  get isRunning(): boolean {
    return this._isRunning;
  }

  start(duration: number, onTick?: (time: number) => void, onEnd?: () => void): void {
    this.stop(); // Clear any existing timer
    
    this._timeRemaining = duration;
    this._isRunning = true;
    this._onTick = onTick;
    this._onEnd = onEnd;

    this._interval = setInterval(() => {
      this._timeRemaining -= 50;
      
      if (this._onTick) {
        this._onTick(this._timeRemaining);
      }

      if (this._timeRemaining <= 0) {
        this.stop();
        if (this._onEnd) {
          this._onEnd();
        }
      }
    }, 50);
  }

  stop(): void {
    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }
    this._isRunning = false;
  }

  reset(): void {
    this.stop();
    this._timeRemaining = 0;
  }

  // Cleanup method
  destroy(): void {
    this.stop();
  }
} 