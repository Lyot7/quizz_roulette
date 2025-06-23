import { test, expect } from '@playwright/test';
import http from 'http';

test.describe('Tests Serveur - Environnement Production', () => {
  // En production, tout est servi par le même serveur sur le port configuré
  const PROD_URL = process.env.PROD_URL || 'https://roulette-next.xyz-agency.com';
  const PROD_PORT = process.env.PROD_PORT || '443';

  test('Le serveur de production devrait être accessible', async () => {
    return new Promise<void>((resolve, reject) => {
      const url = `${PROD_URL}/health`;
      http.get(url, (res) => {
        expect(res.statusCode).toBe(200);
        resolve();
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('La page d\'accueil de production devrait être accessible', async ({ page }) => {
    await page.goto(PROD_URL);
    await expect(page).toHaveTitle(/Roulette Russe Quiz/);
  });

  test('Le favicon de production devrait être accessible', async ({ page }) => {
    const response = await page.goto(`${PROD_URL}/favicon.ico`);
    expect(response?.status()).toBe(200);
  });

  test('Les pages principales de production devraient être accessibles', async ({ page }) => {
    // Page d'accueil
    await page.goto(PROD_URL);
    await expect(page.getByRole('link', { name: /Créer une partie/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Rejoindre une partie/ })).toBeVisible();

    // Page de création
    await page.goto(`${PROD_URL}/create`);
    await expect(page.getByTestId('pseudo-input')).toBeVisible();
    await expect(page.getByTestId('create-room-button')).toBeVisible();

    // Page de rejoindre
    await page.goto(`${PROD_URL}/join`);
    await expect(page.getByTestId('pseudo-input')).toBeVisible();
    await expect(page.getByTestId('room-id-input')).toBeVisible();
    await expect(page.getByTestId('join-room-button')).toBeVisible();
  });

  test('La connexion WebSocket de production devrait fonctionner', async ({ page }) => {
    await page.goto(`${PROD_URL}/create`);
    await page.getByTestId('pseudo-input').fill('TestPlayer');
    await page.getByTestId('create-room-button').click();
    
    // Attendre que la page de room se charge
    await page.waitForURL(/\/room\//);
    
    // Vérifier que la connexion WebSocket est établie
    await expect(page.getByTestId('start-game-button')).toBeVisible();
  });

  test('Les assets statiques de production devraient être accessibles', async ({ page }) => {
    // Test du manifest
    const manifestResponse = await page.goto(`${PROD_URL}/manifest.json`);
    expect(manifestResponse?.status()).toBe(200);

    // Test des icônes PWA
    const iconResponse = await page.goto(`${PROD_URL}/icons/favicon-for-public/web-app-manifest-192x192.png`);
    expect(iconResponse?.status()).toBe(200);
  });

  test('La page hors-ligne devrait être accessible', async ({ page }) => {
    await page.goto(`${PROD_URL}/offline`);
    await expect(page.getByText(/hors-ligne|offline/i)).toBeVisible();
  });
}); 