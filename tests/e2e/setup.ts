import { test as base, expect } from '@playwright/test';

// Extend the base test with custom fixtures
export const test = base.extend({
  // Add any custom fixtures here if needed
});

// Export common test utilities
export const TEST_TIMEOUT = 30000; // 30 seconds timeout for tests
export const BASE_URL = 'http://localhost:3000';

// Helper function to wait for a condition with timeout
export async function waitForCondition(
  condition: () => Promise<boolean>,
  timeout = 5000,
  interval = 100
): Promise<boolean> {
  const startTime = Date.now();
  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  return false;
}

// Helper function to get a random player name
export function getRandomPlayerName(): string {
  return `Player${Math.floor(Math.random() * 1000)}`;
}

// Helper function to wait for all players to be ready
export async function waitForAllPlayersReady(pages: any[]): Promise<void> {
  await Promise.all(pages.map(page => 
    page.waitForSelector('[data-testid="waiting-room"]')
  ));
}

// Helper function to verify player scores
export async function verifyPlayerScore(page: any, expectedScore: number): Promise<void> {
  await expect(page.getByTestId('player-score')).toHaveText(expectedScore.toString());
} 