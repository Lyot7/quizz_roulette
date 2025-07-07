import { useState, useRef } from 'react';
import type { IGameStateManager } from '@/interfaces/IGameStateManager';
import type { Player, Question, PlayerRoundResult } from '@/types';

/**
 * Service de gestion d'état du jeu - Single Responsibility Principle
 * Responsabilité unique : gestion de l'état du jeu et des transitions
 */
export class GameStateManager implements IGameStateManager {
  private _room: { players: Player[]; masterId: string; started: boolean; id: string } | null = null;
  private _currentQuestion: { question: Question; index: number; total: number } | null = null;
  private _gamePhase: 'question' | 'results' | 'waiting' = 'waiting';
  private _roundResults: PlayerRoundResult[] = [];
  private _isAnswered: boolean = false;
  private _timer: number = 20000;
  private _timerRef: NodeJS.Timeout | null = null;

  // State getters
  get room() { return this._room; }
  get currentQuestion() { return this._currentQuestion; }
  get gamePhase() { return this._gamePhase; }
  get roundResults() { return this._roundResults; }
  get isAnswered() { return this._isAnswered; }
  get timer() { return this._timer; }

  // State setters
  updateRoom(room: any): void {
    this._room = room;
  }

  setQuestion(question: { question: Question; index: number; total: number }): void {
    this._currentQuestion = question;
    this.resetForNewQuestion();
  }

  setAnswered(answered: boolean): void {
    this._isAnswered = answered;
  }

  setGamePhase(phase: 'question' | 'results' | 'waiting'): void {
    this._gamePhase = phase;
  }

  setRoundResults(results: PlayerRoundResult[]): void {
    this._roundResults = results;
    this.setGamePhase('results');
  }

  startTimer(): void {
    if (this._timerRef) {
      clearInterval(this._timerRef);
    }
    
    this._timer = 20000;
    this._timerRef = setInterval(() => {
      this._timer -= 50;
      if (this._timer <= 0) {
        this.stopTimer();
      }
    }, 50);
  }

  stopTimer(): void {
    if (this._timerRef) {
      clearInterval(this._timerRef);
      this._timerRef = null;
    }
  }

  resetForNewQuestion(): void {
    this._isAnswered = false;
    this._gamePhase = 'question';
    this._timer = 20000;
    this.stopTimer();
  }

  resetForNewRound(): void {
    this._roundResults = [];
    this._gamePhase = 'waiting';
  }

  // Cleanup method
  destroy(): void {
    this.stopTimer();
  }
}

/**
 * Hook pour utiliser le service GameState - Interface Segregation Principle
 * Chaque hook retourne seulement ce qui est nécessaire
 */
export function useGameState(): IGameStateManager {
  const serviceRef = useRef<GameStateManager | null>(null);
  
  if (!serviceRef.current) {
    serviceRef.current = new GameStateManager();
  }

  return serviceRef.current;
} 