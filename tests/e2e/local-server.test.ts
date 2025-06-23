import { test, expect } from '@playwright/test';
import http from 'http';

test.describe('Tests Serveur - Configuration de Base', () => {
  test('La route de santé devrait être accessible', async () => {
    return new Promise<void>((resolve, reject) => {
      const baseUrl = process.env.NODE_ENV === 'production' 
        ? (process.env.PROD_URL || 'https://roulette-next.xyz-agency.com')
        : 'http://localhost:4000';
      
      http.get(`${baseUrl}/health`, (res) => {
        expect(res.statusCode).toBe(200);
        resolve();
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('La page d\'accueil devrait être accessible', async ({ page }) => {
    const baseUrl = process.env.NODE_ENV === 'production' 
      ? (process.env.PROD_URL || 'https://roulette-next.xyz-agency.com')
      : 'http://localhost:3000';
    
    await page.goto(baseUrl);
    await expect(page).toHaveTitle(/Roulette Russe Quiz/);
  });

  test('Le favicon devrait être accessible', async ({ page }) => {
    const baseUrl = process.env.NODE_ENV === 'production' 
      ? (process.env.PROD_URL || 'https://roulette-next.xyz-agency.com')
      : 'http://localhost:3000';
    
    const response = await page.goto(`${baseUrl}/favicon.ico`);
    expect(response?.status()).toBe(200);
  });
}); 