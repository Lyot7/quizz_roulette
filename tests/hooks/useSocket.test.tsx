import { renderHook, act } from '@testing-library/react';
import { useSocket } from '@/hooks/useSocket';
import { SocketProvider } from '@/context/SocketContext';
import { createTestServer } from '../jest.setup';
import type { RoomSummary, CreateRoomData, JoinRoomData } from '../../../types';

describe('useSocket', () => {
  let cleanup: () => void;
  let server: ReturnType<typeof createTestServer>;

  beforeEach(() => {
    server = createTestServer();
    cleanup = server.cleanup;
  });

  afterEach(() => {
    cleanup();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SocketProvider>{children}</SocketProvider>
  );

  it('should return socket instance and connection state', () => {
    const { result } = renderHook(() => useSocket(), { wrapper });

    expect(result.current.socket).toBeDefined();
    expect(typeof result.current.connected).toBe('boolean');
    expect(result.current.error).toBeNull();
    expect(result.current.reconnecting).toBe(false);
  });

  it('should fetch open rooms', async () => {
    const mockRooms: RoomSummary[] = [
      { id: '1', players: 2, maxPlayers: 4, status: 'waiting' },
      { id: '2', players: 1, maxPlayers: 4, status: 'waiting' },
    ];

    server.io.on('connection', (socket) => {
      socket.on('list_open_rooms', (callback) => {
        callback({ success: true, rooms: mockRooms });
      });
    });

    const { result } = renderHook(() => useSocket(), { wrapper });

    await act(async () => {
      const rooms = await result.current.fetchOpenRooms();
      expect(rooms).toEqual(mockRooms);
    });
  });

  it('should create a room', async () => {
    const mockRoomData: CreateRoomData = {
      maxPlayers: 4,
      settings: {
        initialPoints: 7,
        pointsForCorrectAnswer: 1,
        pointsLostForIncorrectAnswer: 1,
        targetPointsLoss: 1,
      },
    };

    server.io.on('connection', (socket) => {
      socket.on('create_room', (data, callback) => {
        expect(data).toEqual(mockRoomData);
        callback({ success: true, roomId: '123' });
      });
    });

    const { result } = renderHook(() => useSocket(), { wrapper });

    await act(async () => {
      const roomId = await result.current.createRoom(mockRoomData);
      expect(roomId).toBe('123');
    });
  });

  it('should join a room', async () => {
    const mockJoinData: JoinRoomData = {
      name: 'Test Player',
      photoUrl: 'test.jpg',
    };

    server.io.on('connection', (socket) => {
      socket.on('join_room', (data, callback) => {
        expect(data.roomId).toBe('123');
        expect(data.playerData).toEqual(mockJoinData);
        callback({ success: true });
      });
    });

    const { result } = renderHook(() => useSocket(), { wrapper });

    await act(async () => {
      await result.current.joinRoom('123', mockJoinData);
    });
  });

  it('should leave a room', async () => {
    server.io.on('connection', (socket) => {
      socket.on('leave_room', (data, callback) => {
        expect(data.roomId).toBe('123');
        callback({ success: true });
      });
    });

    const { result } = renderHook(() => useSocket(), { wrapper });

    await act(async () => {
      await result.current.leaveRoom('123');
    });
  });

  it('should handle errors', async () => {
    server.io.on('connection', (socket) => {
      socket.on('join_room', (data, callback) => {
        callback({ success: false, error: 'Room is full' });
      });
    });

    const { result } = renderHook(() => useSocket(), { wrapper });

    await act(async () => {
      try {
        await result.current.joinRoom('123', { name: 'Test' });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).toBe('Room is full');
      }
    });
  });

  it('should handle timeouts', async () => {
    server.io.on('connection', (socket) => {
      socket.on('join_room', () => {
        // Ne pas appeler le callback pour simuler un timeout
      });
    });

    const { result } = renderHook(() => useSocket(), { wrapper });

    await act(async () => {
      try {
        await result.current.joinRoom('123', { name: 'Test' });
        fail('Should have thrown a timeout error');
      } catch (error) {
        expect(error.message).toBe('Request timed out');
      }
    });
  });

  it('should handle disconnected state', async () => {
    const { result } = renderHook(() => useSocket(), { wrapper });

    act(() => {
      server.io.close();
    });

    await act(async () => {
      try {
        await result.current.fetchOpenRooms();
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).toBe('Socket not connected');
      }
    });
  });
}); 