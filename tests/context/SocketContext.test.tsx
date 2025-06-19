import React from 'react';
import { render, act, waitFor } from '@testing-library/react';
import { SocketProvider, useSocketContext } from '@/context/SocketContext';
import { createTestServer } from '../jest.setup';

describe('SocketContext', () => {
  let cleanup: () => void;

  beforeEach(() => {
    const server = createTestServer();
    cleanup = server.cleanup;
  });

  afterEach(() => {
    cleanup();
  });

  it('should provide socket instance and connected state', async () => {
    let contextValue;
    
    const TestComponent = () => {
      contextValue = useSocketContext();
      return null;
    };

    render(
      <SocketProvider>
        <TestComponent />
      </SocketProvider>
    );

    // Initial state
    expect(contextValue.socket).toBeDefined();
    expect(contextValue.connected).toBe(false);
    expect(contextValue.error).toBeNull();
    expect(contextValue.reconnecting).toBe(false);

    // Wait for connection
    await waitFor(() => {
      expect(contextValue.connected).toBe(true);
    });
  });

  it('should handle connection errors', async () => {
    let contextValue;
    
    const TestComponent = () => {
      contextValue = useSocketContext();
      return null;
    };

    // Force connection error by using invalid port
    process.env.NEXT_PUBLIC_SOCKET_URL = 'http://localhost:99999';

    render(
      <SocketProvider>
        <TestComponent />
      </SocketProvider>
    );

    await waitFor(() => {
      expect(contextValue.error).toBeTruthy();
      expect(contextValue.connected).toBe(false);
    });
  });

  it('should handle reconnection', async () => {
    let contextValue;
    
    const TestComponent = () => {
      contextValue = useSocketContext();
      return null;
    };

    const { io: server } = createTestServer();

    render(
      <SocketProvider>
        <TestComponent />
      </SocketProvider>
    );

    // Wait for initial connection
    await waitFor(() => {
      expect(contextValue.connected).toBe(true);
    });

    // Simulate server disconnect
    act(() => {
      server.close();
    });

    // Check disconnected state
    await waitFor(() => {
      expect(contextValue.connected).toBe(false);
      expect(contextValue.reconnecting).toBe(true);
    });

    // Restart server
    act(() => {
      server.listen();
    });

    // Check reconnected state
    await waitFor(() => {
      expect(contextValue.connected).toBe(true);
      expect(contextValue.reconnecting).toBe(false);
    });
  });

  it('should cleanup on unmount', () => {
    const { unmount } = render(
      <SocketProvider>
        <div>Test</div>
      </SocketProvider>
    );

    const disconnect = jest.fn();
    const removeAllListeners = jest.fn();

    // Mock socket methods
    const socket = useSocketContext().socket;
    if (socket) {
      socket.disconnect = disconnect;
      socket.removeAllListeners = removeAllListeners;
    }

    unmount();

    expect(disconnect).toHaveBeenCalled();
    expect(removeAllListeners).toHaveBeenCalled();
  });
}); 