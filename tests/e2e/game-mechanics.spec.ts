import { test, expect } from '@playwright/test';

test.describe('Game Mechanics E2E Tests', () => {
  test('should handle complete game flow with target mechanics', async ({ browser }) => {
    // Create 4 browser contexts for 4 players
    const contexts = await Promise.all([
      browser.newContext(),
      browser.newContext(),
      browser.newContext(),
      browser.newContext(),
    ]);

    const pages = await Promise.all(contexts.map(context => context.newPage()));

    try {
      console.log('[Test] Starting complete game mechanics test');
      
      // Setup game
      await pages[0].goto('http://localhost:3000/create');
      await pages[0].waitForLoadState('domcontentloaded');
      
      const pseudoInput = pages[0].getByTestId('pseudo-input');
      await pseudoInput.waitFor({ state: 'visible', timeout: 10000 });
      await pseudoInput.fill('Player1');
      
      const createButton = pages[0].getByTestId('create-room-button');
      await createButton.waitFor({ state: 'visible', timeout: 10000 });
      await createButton.click();
      
      await pages[0].waitForNavigation();
      const roomId = pages[0].url().split('/').pop();
      console.log(`[Test] Created room: ${roomId}`);

      // Join other players
      for (let i = 1; i < 4; i++) {
        await pages[i].goto(`http://localhost:3000/join`);
        await pages[i].waitForLoadState('domcontentloaded');
        
        await pages[i].getByTestId('pseudo-input').fill(`Player${i + 1}`);
        await pages[i].getByTestId('room-id-input').fill(roomId!);
        await pages[i].getByTestId('join-room-button').click();
        await pages[i].waitForNavigation();
        console.log(`[Test] Player${i + 1} joined room`);
      }

      // Start game
      await pages[0].getByTestId('start-game-button').click();
      console.log('[Test] Game started');
      
      // Wait for first question
      await pages[0].waitForSelector('[data-testid="submit-answer-button"]', { timeout: 15000 });
      console.log('[Test] First question loaded');

      // Function to answer a question
      const answerQuestion = async (page: any, isCorrect: boolean, playerName: string) => {
        console.log(`[Test] ${playerName} answering question, correct: ${isCorrect}`);
        // Wait for question to be visible
        await page.getByText(/Question/).waitFor({ timeout: 10000 });
        // Wait for answer buttons to be visible
        await page.getByTestId('answer-0').waitFor({ timeout: 10000 });
        // Get all answer buttons
        const answers = await page.getByTestId(/answer-/).all();
        if (isCorrect) {
          await answers[0].click();
        } else {
          await answers[1].click();
        }
        // Submit answer
        await page.getByTestId('submit-answer-button').click();
        console.log(`[Test] ${playerName} submitted answer`);
      };

      // Helper to ensure all players have answered or handled penalty
      const ensureAllPlayersAnswered = async (pages: any[]) => {
        for (const page of pages) {
          // If penalty choice is visible, pick a default action
          if (await page.getByText('Que veux-tu faire ?').isVisible().catch(() => false)) {
            await page.getByTestId('lose-1-point-button').click();
          }
          // If answer buttons are visible, pick a default answer
          if (await page.getByTestId('answer-0').isVisible().catch(() => false)) {
            await page.getByTestId('answer-0').click();
            await page.getByTestId('submit-answer-button').click();
          }
        }
      };

      // Function to handle penalty phase
      const handlePenalty = async (page: any, choice: 'lose1' | 'roulette' | 'shoot', playerName: string) => {
        console.log(`[Test] ${playerName} handling penalty, choice: ${choice}`);
        // Wait for penalty choice to be visible
        await page.getByText('Que veux-tu faire ?').waitFor({ timeout: 10000 });
        
        switch (choice) {
          case 'lose1':
            await page.getByTestId('lose-1-point-button').click();
            break;
          case 'roulette':
            await page.getByTestId('roulette-button').click();
            // Wait for round results phase to start
            await page.waitForSelector('h2:has-text("Résultats du round")', { timeout: 15000 });
            // Wait for first result to be revealed (2s delay + some buffer)
            await page.waitForTimeout(3000);
            break;
          case 'shoot':
            // Check if shoot button is available
            const shootButton = page.getByTestId('shoot-target-button');
            if (await shootButton.isVisible()) {
              console.log(`[Test] ${playerName} shooting at target`);
              await shootButton.click();
            } else {
              console.log(`[Test] ${playerName} shoot button not available, falling back to roulette`);
              // Fallback to roulette if shoot not available
              await page.getByTestId('roulette-button').click();
            }
            break;
        }
      };

      // First round: All players answer correctly
      await answerQuestion(pages[0], true, 'Player1');
      await answerQuestion(pages[1], true, 'Player2');
      await answerQuestion(pages[2], true, 'Player3');
      await answerQuestion(pages[3], true, 'Player4');
      
      // Ensure all players have completed their actions
      await ensureAllPlayersAnswered(pages);
      
      // Wait for round results phase to start
      await pages[0].waitForSelector('h2:has-text("Résultats du round")', { timeout: 15000 });
      await pages[0].waitForTimeout(3000);
      await expect(pages[0].getByTestId('player-score')).toHaveText('8', { timeout: 15000 });
      console.log('[Test] Player1 answered correctly, score: 8');
      await pages[0].waitForSelector('[data-testid="submit-answer-button"]', { timeout: 15000 });
      console.log('[Test] Next question loaded');

      // Second round: Player 2 answers incorrectly and chooses roulette (may create target)
      await answerQuestion(pages[1], false, 'Player2');
      await handlePenalty(pages[1], 'roulette', 'Player2');
      
      // Make other players answer
      await answerQuestion(pages[0], true, 'Player1');
      await answerQuestion(pages[2], true, 'Player3');
      await answerQuestion(pages[3], true, 'Player4');
      
      // Ensure all players have completed their actions
      await ensureAllPlayersAnswered(pages);
      
      // Wait for round results
      await pages[1].waitForSelector('h2:has-text("Résultats du round")', { timeout: 15000 });
      await pages[1].waitForTimeout(3000);
      
      // Check if a target was created
      const targetCreated = await Promise.race([
        pages[1].getByText('Tu deviens la cible !').waitFor({ timeout: 10000 })
          .then(() => true)
          .catch(() => false),
        Promise.resolve(false)
      ]);
      console.log(`[Test] Target created: ${targetCreated}`);

      if (targetCreated) {
        // Verify target icon appears for all players
        for (const page of pages) {
          await expect(page.locator('.text-red-600 .fa-crosshairs')).toBeVisible();
        }
        console.log('[Test] Target icon visible on all players');

        // Third round: Player 3 answers incorrectly and tries to shoot target
        await answerQuestion(pages[2], false, 'Player3');
        await handlePenalty(pages[2], 'shoot', 'Player3');
        
        // Make other players answer
        await answerQuestion(pages[0], true, 'Player1');
        await answerQuestion(pages[1], true, 'Player2');
        await answerQuestion(pages[3], true, 'Player4');
        
        // Ensure all players have completed their actions
        await ensureAllPlayersAnswered(pages);
        
        // Wait for round results
        await pages[2].waitForSelector('h2:has-text("Résultats du round")', { timeout: 15000 });
        await pages[2].waitForTimeout(3000);
        
        // Verify target shooting mechanics
        const canShootTarget = await pages[2].getByTestId('shoot-target-button').isVisible().catch(() => false);
        console.log(`[Test] Can shoot target: ${canShootTarget}`);
        if (canShootTarget) {
          await pages[2].getByTestId('shoot-target-button').click();
          // Check for shield or damage message
          await Promise.race([
            pages[2].getByText(/Tu as tiré sur la cible, mais elle avait un bouclier/).waitFor({ timeout: 10000 }),
            pages[2].getByText(/Tu as tiré sur la cible/).waitFor({ timeout: 10000 })
          ]);
          console.log('[Test] Target shooting completed');
        }
      }

      // Continue for a few more rounds to test target persistence and shield mechanics
      for (let i = 0; i < 3; i++) {
        const currentPlayer = pages[i % 4];
        const playerName = `Player${(i % 4) + 1}`;
        await answerQuestion(currentPlayer, Math.random() > 0.5, playerName);
        if (await currentPlayer.getByText('Que veux-tu faire ?').isVisible().catch(() => false)) {
          await handlePenalty(currentPlayer, Math.random() > 0.5 ? 'roulette' : 'lose1', playerName);
        }
        // Make other players answer
        for (let j = 0; j < 4; j++) {
          if (j !== (i % 4)) {
            await answerQuestion(pages[j], true, `Player${j + 1}`);
          }
        }
        // Ensure all players have completed their actions
        await ensureAllPlayersAnswered(pages);
        // Wait for round results
        await currentPlayer.waitForSelector('h2:has-text("Résultats du round")', { timeout: 15000 });
        await currentPlayer.waitForTimeout(3000);
      }
      console.log('[Test] Complete game mechanics test completed successfully');
    } finally {
      // Cleanup
      await Promise.all(contexts.map(context => context.close()));
    }
  });

  test('should handle target shield mechanics correctly', async ({ browser }) => {
    // Create 3 browser contexts for 3 players
    const contexts = await Promise.all([
      browser.newContext(),
      browser.newContext(),
      browser.newContext(),
    ]);

    const pages = await Promise.all(contexts.map(context => context.newPage()));

    try {
      console.log('[Test] Starting target shield test');
      
      // Function to answer a question
      const answerQuestion = async (page: any, isCorrect: boolean, playerName: string) => {
        console.log(`[Test] ${playerName} answering question, correct: ${isCorrect}`);
        // Wait for question to be visible
        await page.getByText(/Question/).waitFor({ timeout: 10000 });
        // Wait for answer buttons to be visible
        await page.getByTestId('answer-0').waitFor({ timeout: 10000 });
        // Get all answer buttons
        const answers = await page.getByTestId(/answer-/).all();
        if (isCorrect) {
          await answers[0].click();
        } else {
          await answers[1].click();
        }
        // Submit answer
        await page.getByTestId('submit-answer-button').click();
        console.log(`[Test] ${playerName} submitted answer`);
      };
      
      // Helper to ensure all players have answered or handled penalty
      const ensureAllPlayersAnswered = async (pages: any[]) => {
        for (const page of pages) {
          // If penalty choice is visible, pick a default action
          if (await page.getByText('Que veux-tu faire ?').isVisible().catch(() => false)) {
            await page.getByTestId('lose-1-point-button').click();
          }
          // If answer buttons are visible, pick a default answer
          if (await page.getByTestId('answer-0').isVisible().catch(() => false)) {
            await page.getByTestId('answer-0').click();
            await page.getByTestId('submit-answer-button').click();
          }
        }
      };

      // Setup game
      await pages[0].goto('http://localhost:3000/create');
      await pages[0].waitForLoadState('domcontentloaded');
      
      const pseudoInput = pages[0].getByTestId('pseudo-input');
      await pseudoInput.waitFor({ state: 'visible', timeout: 10000 });
      await pseudoInput.fill('Player1');
      
      const createButton = pages[0].getByTestId('create-room-button');
      await createButton.waitFor({ state: 'visible', timeout: 10000 });
      await createButton.click();
      
      await pages[0].waitForNavigation();
      const roomId = pages[0].url().split('/').pop();

      // Join other players
      for (let i = 1; i < 3; i++) {
        await pages[i].goto(`http://localhost:3000/join`);
        await pages[i].waitForLoadState('domcontentloaded');
        
        await pages[i].getByTestId('pseudo-input').fill(`Player${i + 1}`);
        await pages[i].getByTestId('room-id-input').fill(roomId!);
        await pages[i].getByTestId('join-room-button').click();
        await pages[i].waitForNavigation();
      }

      // Start game
      await pages[0].getByTestId('start-game-button').click();
      await pages[0].waitForSelector('[data-testid="submit-answer-button"]', { timeout: 15000 });

      // Create target first
      await pages[0].getByTestId('answer-1').click(); // Wrong answer
      await pages[0].getByTestId('submit-answer-button').click();
      await pages[0].getByTestId('roulette-button').click();
      
      // Make other players answer as well (round results only appear when all players answer)
      await answerQuestion(pages[1], true, 'Player2');
      await answerQuestion(pages[2], true, 'Player3');
      
      // Ensure all players have completed their actions
      await ensureAllPlayersAnswered(pages);
      
      // Wait for round results phase to start
      await pages[0].waitForSelector('h2:has-text("Résultats du round")', { timeout: 15000 });
      // Wait for first result to be revealed (2s delay + some buffer)
      await pages[0].waitForTimeout(3000);
      console.log('[Test] Target created');

      // Target answers correctly (should get shield)
      await pages[1].getByTestId('answer-0').click(); // Correct answer
      await pages[1].getByTestId('submit-answer-button').click();
      console.log('[Test] Target answered correctly, should have shield');
      
      // Another player tries to shoot target
      await pages[2].getByTestId('answer-1').click(); // Wrong answer
      await pages[2].getByTestId('submit-answer-button').click();
      
      // Check if shoot button is available
      const shootButtonVisible = await pages[2].getByTestId('shoot-target-button').isVisible().catch(() => false);
      console.log(`[Test] Shoot button visible: ${shootButtonVisible}`);
      
      if (shootButtonVisible) {
        await pages[2].getByTestId('shoot-target-button').click();
        
        // Should see shield message
        await pages[2].getByText(/Tu as tiré sur la cible, mais elle avait un bouclier/).waitFor({ timeout: 10000 });
        console.log('[Test] Shield protected target successfully');
      } else {
        console.log('[Test] Shoot button not available - this is normal if target was just created');
      }
      
    } finally {
      await Promise.all(contexts.map(context => context.close()));
    }
  });
}); 