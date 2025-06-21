import { test, expect } from '@playwright/test';
import http from 'http';

test.describe('Test du serveur local', () => {
  test('La page d\'accueil devrait être accessible', async () => {
    return new Promise<void>((resolve, reject) => {
      http.get('http://localhost:4000/', (res) => {
        expect(res.statusCode).toBe(200);
        resolve();
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('Le favicon devrait être accessible', async () => {
    return new Promise<void>((resolve, reject) => {
      http.get('http://localhost:4000/favicon.ico', (res) => {
        expect(res.statusCode).toBe(200);
        resolve();
      }).on('error', (err) => {
        reject(err);
      });
    });
  });

  test('La route de santé devrait être accessible', async () => {
    return new Promise<void>((resolve, reject) => {
      http.get('http://localhost:4000/health', (res) => {
        expect(res.statusCode).toBe(200);
        resolve();
      }).on('error', (err) => {
        reject(err);
      });
    });
  });
}); 