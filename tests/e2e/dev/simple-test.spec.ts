import { test, expect } from '@playwright/test';

test.describe('Simple UI Tests', () => {
  test('should be able to create a room and see all elements', async ({ page }) => {
    console.log('[Test] Starting simple UI test');
    
    // Navigate to create page
    await page.goto('http://localhost:3000/create');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('[Test] On create page');
    
    // Check if pseudo input is visible
    const pseudoInput = page.getByTestId('pseudo-input');
    await expect(pseudoInput).toBeVisible();
    console.log('[Test] Pseudo input is visible');
    
    // Fill pseudo
    await pseudoInput.fill('TestPlayer');
    console.log('[Test] Filled pseudo');
    
    // Check if create button is visible and enabled
    const createButton = page.getByTestId('create-room-button');
    await expect(createButton).toBeVisible();
    await expect(createButton).toBeEnabled();
    console.log('[Test] Create button is visible and enabled');
    
    // Click create button
    await createButton.click();
    console.log('[Test] Clicked create button');
    
    // Wait for navigation to room page
    await page.waitForNavigation();
    console.log('[Test] Navigated to room page');
    
    // Check if we're on a room page
    await expect(page.getByRole('heading', { name: /Salle/ })).toBeVisible();
    console.log('[Test] Room heading is visible');
    
    // Check if start game button is visible (for MJ)
    const startButton = page.getByTestId('start-game-button');
    await expect(startButton).toBeVisible();
    console.log('[Test] Start game button is visible');
    
    console.log('[Test] Simple UI test completed successfully');
  });

  test('should be able to join a room', async ({ page }) => {
    console.log('[Test] Starting join room test');
    
    // Navigate to join page
    await page.goto('http://localhost:3000/join');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('[Test] On join page');
    
    // Check if inputs are visible
    const pseudoInput = page.getByTestId('pseudo-input');
    const roomIdInput = page.getByTestId('room-id-input');
    
    await expect(pseudoInput).toBeVisible();
    await expect(roomIdInput).toBeVisible();
    console.log('[Test] Join inputs are visible');
    
    // Fill inputs
    await pseudoInput.fill('JoinPlayer');
    await roomIdInput.fill('TEST123');
    console.log('[Test] Filled join inputs');
    
    // Check if join button is visible and enabled
    const joinButton = page.getByTestId('join-room-button');
    await expect(joinButton).toBeVisible();
    await expect(joinButton).toBeEnabled();
    console.log('[Test] Join button is visible and enabled');
    
    console.log('[Test] Join room test completed successfully');
  });

  test('should show correct elements on home page', async ({ page }) => {
    console.log('[Test] Starting home page test');
    
    // Navigate to home page
    await page.goto('http://localhost:3000/');
    await page.waitForLoadState('domcontentloaded');
    
    console.log('[Test] On home page');
    
    // Check if main buttons are visible
    const createButton = page.getByRole('link', { name: /Créer une partie/ });
    const joinButton = page.getByRole('link', { name: /Rejoindre une partie/ });
    
    await expect(createButton).toBeVisible();
    await expect(joinButton).toBeVisible();
    console.log('[Test] Home page buttons are visible');
    
    console.log('[Test] Home page test completed successfully');
  });
}); 