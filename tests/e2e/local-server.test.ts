import { spawn } from 'child_process';
import http from 'http';

describe('Test du serveur local', () => {
  let server: any;

  beforeAll(() => {
    server = spawn('node', ['../../server/dist/server/src/index.js'], {
      stdio: 'pipe',
      env: { ...process.env, NODE_ENV: 'production', PORT: '4000' }
    });

    server.stdout.on('data', (data: Buffer) => {
      console.log('Server output:', data.toString());
    });

    server.stderr.on('data', (data: Buffer) => {
      console.log('Server error:', data.toString());
    });

    // Attendre que le serveur démarre
    return new Promise(resolve => setTimeout(resolve, 3000));
  });

  afterAll(() => {
    server?.kill();
  });

  test('La page d\'accueil devrait être accessible', (done) => {
    http.get('http://localhost:4000/', (res) => {
      expect(res.statusCode).toBe(200);
      done();
    }).on('error', (err) => {
      done(err);
    });
  });

  test('Le favicon devrait être accessible', (done) => {
    http.get('http://localhost:4000/favicon.ico', (res) => {
      expect(res.statusCode).toBe(200);
      done();
    }).on('error', (err) => {
      done(err);
    });
  });

  test('La route de santé devrait être accessible', (done) => {
    http.get('http://localhost:4000/health', (res) => {
      expect(res.statusCode).toBe(200);
      done();
    }).on('error', (err) => {
      done(err);
    });
  });
}); 