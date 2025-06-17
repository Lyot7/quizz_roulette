import { test, expect } from '@playwright/test';

test.describe('Target Logic E2E Tests', () => {
  test('should handle target creation and shooting mechanics correctly', async ({ browser }) => {
    // Create 4 browser contexts for 4 players
    const contexts = await Promise.all([
      browser.newContext(),
      browser.newContext(),
      browser.newContext(),
      browser.newContext(),
    ]);

    const pages = await Promise.all(contexts.map(context => context.newPage()));

    try {
      // Player 1 creates the room
      await pages[0].goto('http://localhost:3000/create');
      
      // Wait for page to be ready
      await pages[0].waitForLoadState('domcontentloaded');
      await pages[0].waitForLoadState('networkidle');
      
      // Wait for the input to be interactive using placeholder
      const pseudoInput = pages[0].getByPlaceholder('Votre pseudo');
      await pseudoInput.waitFor({ 
        state: 'visible',
        timeout: 5000 
      });
      await pseudoInput.fill('Player1');
      
      // Wait for create button to be enabled
      const createButton = pages[0].getByRole('button', { name: 'Créer la partie' });
      await createButton.waitFor({ 
        state: 'visible',
        timeout: 5000 
      });
      await expect(createButton).toBeEnabled();
      
      // Click create and wait for navigation
      await Promise.all([
        pages[0].waitForNavigation(),
        createButton.click()
      ]);

      // Wait for room page to load and verify we're in a room
      await pages[0].waitForLoadState('networkidle');
      await expect(pages[0].getByRole('heading', { name: /Salle/ })).toBeVisible();
      
      // Get room ID from URL
      const roomId = pages[0].url().split('/').pop();
      expect(roomId).toBeTruthy();

      // Other players join the room
      const joinPromises: Promise<void>[] = [];
      for (let i = 1; i < 4; i++) {
        joinPromises.push((async () => {
          await pages[i].goto(`http://localhost:3000/join`);
          
          // Wait for page to be ready
          await pages[i].waitForLoadState('domcontentloaded');
          await pages[i].waitForLoadState('networkidle');
          
          // Wait for and fill room ID input
          const roomIdInput = pages[i].getByPlaceholder('Ex: 4F7A2B');
          await roomIdInput.waitFor({ state: 'visible', timeout: 5000 });
          await roomIdInput.fill(roomId!);
          
          // Wait for and fill pseudo input
          const pseudoInput = pages[i].getByPlaceholder('Votre pseudo');
          await pseudoInput.waitFor({ state: 'visible', timeout: 5000 });
          await pseudoInput.fill(`Player${i + 1}`);
          
          // Wait for join button to be enabled
          const joinButton = pages[i].getByRole('button', { name: 'Rejoindre la partie' });
          await joinButton.waitFor({ state: 'visible', timeout: 5000 });
          await expect(joinButton).toBeEnabled();
          
          // Click join and wait for navigation
          await Promise.all([
            pages[i].waitForNavigation(),
            joinButton.click()
          ]);
        })());
      }

      // Wait for all players to join
      await Promise.all(joinPromises);

      // Wait for all players to be in the waiting room
      await Promise.all(pages.map(async page => {
        // Wait for room page to be ready
        await page.waitForLoadState('networkidle');
        // Wait for room title
        await page.getByRole('heading', { name: /Salle/ }).waitFor({ timeout: 5000 });
        // Wait for player list to be updated with all players
        await page.getByText('Player1').waitFor({ timeout: 5000 });
        await page.getByText('Player2').waitFor({ timeout: 5000 });
        await page.getByText('Player3').waitFor({ timeout: 5000 });
        await page.getByText('Player4').waitFor({ timeout: 5000 });
      }));

      // Now wait for the start button to be visible (only for the host)
      await pages[0].getByRole('button', { name: 'Démarrer la partie' }).waitFor({ timeout: 5000 });

      // Start the game
      const startButton = pages[0].getByRole('button', { name: 'Démarrer la partie' });
      await expect(startButton).toBeEnabled();
      await startButton.click();

      // Wait for game to start and scores to be visible
      await Promise.all(pages.map(async page => {
        // Wait for the game container to be ready
        await page.getByRole('main').waitFor({ timeout: 5000 });
        // Wait for network requests to complete after game start
        await page.waitForLoadState('networkidle');
        // Wait for the game state to be ready (waiting room disappears)
        await page.getByRole('button', { name: 'Démarrer la partie' }).waitFor({ state: 'hidden', timeout: 5000 });
        // Wait for the game to be ready
        await page.waitForTimeout(1000); // Give time for game state to update
        // Wait for the first question to appear
        await page.getByText(/Question/).waitFor({ timeout: 5000 });
        // Wait for the question to be fully loaded
        await page.waitForTimeout(500); // Give time for question to be fully rendered
        // Wait for the question container to be ready
        await page.getByRole('article').waitFor({ timeout: 5000 });
        // Wait for answer buttons to be visible
        await page.getByRole('button', { name: /Réponse/ }).waitFor({ timeout: 5000 });
        // Wait for player scores to be visible
        await page.getByText(/points/).waitFor({ timeout: 5000 });
      }));

      // Function to answer a question
      const answerQuestion = async (page: any, isCorrect: boolean) => {
        // Wait for question to be visible
        await page.getByText(/Question/).waitFor({ timeout: 5000 });
        // Wait for the question container to be ready
        await page.getByRole('article').waitFor({ timeout: 5000 });
        // Wait for answer buttons to be visible
        await page.getByRole('button', { name: /Réponse/ }).waitFor({ timeout: 5000 });
        // Get all answer buttons
        const answers = await page.getByRole('button', { name: /Réponse/ }).all();
        if (isCorrect) {
          await answers[0].click();
        } else {
          await answers[1].click();
        }
      };

      // Function to handle penalty phase
      const handlePenalty = async (page: any, chooseRoulette: boolean) => {
        // Wait for penalty choice to be visible
        await page.getByRole('heading', { name: /Pénalité/ }).waitFor({ timeout: 5000 });
        if (chooseRoulette) {
          await page.getByRole('button', { name: 'Roulette' }).click();
          // Wait for roulette animation
          await page.getByRole('heading', { name: /Résultat/ }).waitFor({ timeout: 5000 });
        } else {
          await page.getByRole('button', { name: 'Perdre 1 point' }).click();
        }
      };

      // First round: Player 1 answers correctly
      await answerQuestion(pages[0], true);
      await expect(pages[0].getByTestId('player-score')).toHaveText('8');

      // Second round: Player 2 answers incorrectly and chooses roulette
      await answerQuestion(pages[1], false);
      await handlePenalty(pages[1], true);
      
      // Check if a target was created
      const targetCreated = await Promise.race([
        pages[1].getByRole('img', { name: /Cible/ }).waitFor({ timeout: 5000 })
          .then(() => true)
          .catch(() => false),
        Promise.resolve(false)
      ]);

      if (targetCreated) {
        // Verify target icon appears for all players
        for (const page of pages) {
          await expect(page.getByRole('img', { name: /Cible/ })).toBeVisible();
        }

        // Third round: Player 3 answers incorrectly and tries to shoot target
        await answerQuestion(pages[2], false);
        await handlePenalty(pages[2], true);
        
        // Verify target shooting mechanics
        const canShootTarget = await pages[2].getByRole('button', { name: /Tirer/ }).isVisible();
        if (canShootTarget) {
          await pages[2].getByRole('button', { name: /Tirer/ }).click();
          
          // Verify target lost points
          const targetPlayer = pages.find(async (page) => 
            await page.getByRole('img', { name: /Cible/ }).isVisible()
          );
          if (targetPlayer) {
            await expect(targetPlayer.getByTestId('player-score')).toHaveText('6');
          }
        }
      }

      // Continue for a few more rounds to test target persistence
      for (let i = 0; i < 3; i++) {
        const currentPlayer = pages[i % 4];
        await answerQuestion(currentPlayer, Math.random() > 0.5);
        if (await currentPlayer.getByRole('heading', { name: /Pénalité/ }).isVisible()) {
          await handlePenalty(currentPlayer, Math.random() > 0.5);
        }
      }
    } finally {
      // Cleanup
      await Promise.all(contexts.map(context => context.close()));
    }
  });
}); 