import { test, expect } from '@playwright/test';
import http from 'http';

test.describe('Tests Serveur - Environnement Développement', () => {
  test('Le serveur backend (port 4000) devrait être accessible', async () => {
    return new Promise<void>((resolve, reject) => {
      http.get('http://localhost:4000/health', (res) => {
        expect(res.statusCode).toBe(200);
        resolve();
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('Le serveur backend devrait avoir une route ping', async () => {
    return new Promise<void>((resolve, reject) => {
      http.get('http://localhost:4000/ping', (res) => {
        expect(res.statusCode).toBe(200);
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          expect(data).toBe('pong');
          resolve();
        });
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('Le serveur backend devrait retourner des infos de dev sur /', async () => {
    return new Promise<void>((resolve, reject) => {
      http.get('http://localhost:4000/', (res) => {
        expect(res.statusCode).toBe(200);
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          const response = JSON.parse(data);
          expect(response.environment).toBe('development');
          expect(response.socketUrl).toContain('ws://localhost:4000/socket.io/');
          resolve();
        });
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('Le client frontend (port 3000) devrait être accessible', async ({ page }) => {
    await page.goto('http://localhost:3000/');
    await expect(page).toHaveTitle(/Roulette Russe Quiz/);
  });

  test('Le favicon du frontend devrait être accessible', async ({ page }) => {
    const response = await page.goto('http://localhost:3000/favicon.ico');
    expect(response?.status()).toBe(200);
  });

  test('Les pages principales du frontend devraient être accessibles', async ({ page }) => {
    // Page d'accueil
    await page.goto('http://localhost:3000/');
    await expect(page.getByRole('link', { name: /Créer une partie/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Rejoindre une partie/ })).toBeVisible();

    // Page de création
    await page.goto('http://localhost:3000/create');
    await expect(page.getByTestId('pseudo-input')).toBeVisible();
    await expect(page.getByTestId('create-room-button')).toBeVisible();

    // Page de rejoindre
    await page.goto('http://localhost:3000/join');
    await expect(page.getByTestId('pseudo-input')).toBeVisible();
    await expect(page.getByTestId('room-id-input')).toBeVisible();
    await expect(page.getByTestId('join-room-button')).toBeVisible();
  });

  test('La connexion WebSocket devrait fonctionner', async ({ page }) => {
    await page.goto('http://localhost:3000/create');
    await page.getByTestId('pseudo-input').fill('TestPlayer');
    await page.getByTestId('create-room-button').click();
    
    // Attendre que la page de room se charge
    await page.waitForURL(/\/room\//);
    
    // Vérifier que la connexion WebSocket est établie
    // (indirectement via l'affichage du bouton start game)
    await expect(page.getByTestId('start-game-button')).toBeVisible();
  });
}); 