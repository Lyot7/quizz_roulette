import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { AddressInfo } from 'net';
import { io as ioc } from 'socket.io-client';

// Polyfills nécessaires pour Node.js
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder as any;

// Mock pour next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// Helper pour créer un serveur Socket.IO de test
export function createTestServer() {
  const httpServer = createServer();
  const io = new Server(httpServer);
  httpServer.listen();
  const { port } = httpServer.address() as AddressInfo;
  const clientSocket = ioc(`http://localhost:${port}`);
  
  return {
    io,
    clientSocket,
    httpServer,
    cleanup: () => {
      io.close();
      clientSocket.close();
      httpServer.close();
    },
  };
}

// Nettoyage après chaque test
afterEach(() => {
  jest.clearAllMocks();
}); 