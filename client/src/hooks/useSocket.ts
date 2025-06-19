import { useContext, useCallback, useEffect, useMemo } from 'react';
import { SocketContext } from '@/context/SocketContext';
import { retry } from '@/utils/retry';
import { createError, ErrorCode } from '@/utils/errors';
import { useToast } from '@/components/Toast';
import type { ClientToServerEvents, ServerToClientEvents } from '@/types/socket';
import type { 
  RoomSummary, 
  CreateRoomData, 
  JoinRoomData, 
  RoomResponse,
  Room 
} from "../../../types/room";

// Options de retry spécifiques pour chaque type d'opération
const criticalOperationOptions = {
  maxAttempts: 5,
  initialDelay: 1000,
  maxDelay: 15000,
  onRetry: (error: Error, attempt: number) => {
    console.warn(`Retry attempt ${attempt} after error: ${error.message}`);
  }
};

const nonCriticalOperationOptions = {
  maxAttempts: 2,
  initialDelay: 500,
  maxDelay: 2000,
  onRetry: (error: Error, attempt: number) => {
    console.info(`Retry attempt ${attempt} after error: ${error.message}`);
  }
};

export interface UseSocketReturn {
  socket: ReturnType<typeof useSocketContext>['socket'];
  connected: boolean;
  error: Error | null;
  reconnecting: boolean;
  isReady: boolean;
  fetchOpenRooms: () => Promise<RoomSummary[]>;
  joinRoom: (roomId: string, playerData: JoinRoomData) => Promise<void>;
  createRoom: (roomData: CreateRoomData) => Promise<string>;
  leaveRoom: (roomId: string) => Promise<void>;
  getRoomDetails: (roomId: string) => Promise<Room>;
}

export function useSocket(): UseSocketReturn {
  const context = useContext(SocketContext);
  const { showToast } = useToast();

  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }

  const { socket } = context;

  const emitWithRetry = useCallback(async <T extends keyof ClientToServerEvents>(
    event: T,
    ...args: Parameters<ClientToServerEvents[T]>
  ): Promise<void> => {
    try {
      await retry(
        async () => {
          if (!socket.connected) {
            throw createError(
              ErrorCode.SOCKET_DISCONNECTED,
              'Socket is not connected',
              { event, args }
            );
          }

          return new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
              reject(createError(
                ErrorCode.SOCKET_TIMEOUT,
                'Socket event timed out',
                { event, args }
              ));
            }, 5000);

            socket.emit(event, ...args, (...response: any[]) => {
              clearTimeout(timeout);
              if (response[0]?.error) {
                reject(createError(
                  ErrorCode.SOCKET_CONNECTION_FAILED,
                  response[0].error,
                  { event, args, response }
                ));
              } else {
                resolve();
              }
            });
          });
        },
        {
          maxAttempts: 3,
          backoff: 'exponential',
          onError: (error) => {
            showToast({
              message: error.toUserMessage(),
              type: 'error',
              duration: 5000
            });
          }
        }
      );
    } catch (error: unknown) {
      const appError = createError(
        ErrorCode.UNKNOWN_ERROR,
        'Failed to emit socket event after retries',
        { event, args },
        error instanceof Error ? error : undefined
      );
      showToast({
        message: appError.toUserMessage(),
        type: 'error',
        duration: 5000
      });
      throw appError;
    }
  }, [socket, showToast]);

  const on = useCallback(<T extends keyof ServerToClientEvents>(
    event: T,
    callback: ServerToClientEvents[T]
  ) => {
    socket.on(event, callback);
    return () => {
      socket.off(event, callback);
    };
  }, [socket]);

  useEffect(() => {
    const handleConnect = () => {
      showToast({
        message: 'Connexion établie avec le serveur',
        type: 'success',
        duration: 3000
      });
    };

    const handleDisconnect = (reason: string) => {
      showToast({
        message: 'Connexion perdue avec le serveur. Tentative de reconnexion...',
        type: 'warning',
        duration: 5000
      });
    };

    const handleError = (error: Error) => {
      const appError = createError(
        ErrorCode.SOCKET_CONNECTION_FAILED,
        error.message,
        {},
        error
      );
      showToast({
        message: appError.toUserMessage(),
        type: 'error',
        duration: 5000
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('error', handleError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('error', handleError);
    };
  }, [socket, showToast]);

  // Fonction de base pour fetch les rooms
  const baseFetchOpenRooms = useCallback((): Promise<RoomSummary[]> => {
    return new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Socket not connected"));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error("Request timed out"));
      }, 5000);

      socket.emit('list_open_rooms', (response: { success: boolean; rooms?: RoomSummary[]; error?: string }) => {
        clearTimeout(timeout);
        if (response.success && response.rooms) {
          resolve(response.rooms);
        } else {
          reject(new Error(response.error || "Failed to fetch rooms"));
        }
      });
    });
  }, [socket]);

  // Fonction de base pour rejoindre une room
  const baseJoinRoom = useCallback((roomId: string, playerData: JoinRoomData): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Socket not connected"));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error("Request timed out"));
      }, 5000);

      socket.emit('join_room', { roomId, playerData }, (response: RoomResponse) => {
        clearTimeout(timeout);
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.error || "Failed to join room"));
        }
      });
    });
  }, [socket]);

  // Fonction de base pour créer une room
  const baseCreateRoom = useCallback((roomData: CreateRoomData): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Socket not connected"));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error("Request timed out"));
      }, 5000);

      socket.emit('create_room', roomData, (response: RoomResponse) => {
        clearTimeout(timeout);
        if (response.success && response.roomId) {
          resolve(response.roomId);
        } else {
          reject(new Error(response.error || "Failed to create room"));
        }
      });
    });
  }, [socket]);

  // Fonction de base pour quitter une room
  const baseLeaveRoom = useCallback((roomId: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Socket not connected"));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error("Request timed out"));
      }, 5000);

      socket.emit('leave_room', { roomId }, (response: { success: boolean; error?: string }) => {
        clearTimeout(timeout);
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.error || "Failed to leave room"));
        }
      });
    });
  }, [socket]);

  // Fonction de base pour obtenir les détails d'une room
  const baseGetRoomDetails = useCallback((roomId: string): Promise<Room> => {
    return new Promise((resolve, reject) => {
      if (!socket) {
        reject(new Error("Socket not connected"));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error("Request timed out"));
      }, 5000);

      socket.emit('get_room_details', { roomId }, (response: { success: boolean; room?: Room; error?: string }) => {
        clearTimeout(timeout);
        if (response.success && response.room) {
          resolve(response.room);
        } else {
          reject(new Error(response.error || "Failed to get room details"));
        }
      });
    });
  }, [socket]);

  // Création des versions avec retry des fonctions
  const fetchOpenRooms = useMemo(
    () => createRetryable(baseFetchOpenRooms, nonCriticalOperationOptions),
    [baseFetchOpenRooms]
  );

  const joinRoom = useMemo(
    () => createRetryable(baseJoinRoom, criticalOperationOptions),
    [baseJoinRoom]
  );

  const createRoom = useMemo(
    () => createRetryable(baseCreateRoom, criticalOperationOptions),
    [baseCreateRoom]
  );

  const leaveRoom = useMemo(
    () => createRetryable(baseLeaveRoom, criticalOperationOptions),
    [baseLeaveRoom]
  );

  const getRoomDetails = useMemo(
    () => createRetryable(baseGetRoomDetails, nonCriticalOperationOptions),
    [baseGetRoomDetails]
  );

  // Log des erreurs de connexion en production
  useEffect(() => {
    if (error && process.env.NODE_ENV === 'production') {
      console.error('Socket connection error:', error);
    }
  }, [error]);

  return {
    socket,
    connected: socket.connected,
    error: error,
    reconnecting: false,
    isReady: socket.connected && !error,
    fetchOpenRooms,
    joinRoom,
    createRoom,
    leaveRoom,
    getRoomDetails
  };
} 