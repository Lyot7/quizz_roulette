import { io, Socket } from 'socket.io-client';
import { EVENTS } from '../../constants/game';

type Callback = (data?: any) => void;
type EventsMap = { [key: string]: Callback[] };

class SocketIOClient {
  private socket: Socket | null = null;
  private events: EventsMap = {};
  private url: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.setupBeforeUnload();
    }
  }

  connect(customUrl?: string): void {
    if (typeof window === 'undefined') return;
    
    // Generate Socket.IO URL based on current location
    const protocol = window.location.protocol;
    const host = window.location.host;
    const url = customUrl || `${protocol}//${host}`;
    
    this.url = url;
    console.log(`Attempting to connect to Socket.IO at ${url}`);
    
    this.socket = io(url, {
      path: '/api/socket',
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling'],
      autoConnect: true,
      forceNew: true,
    });

    this.socket.on('connect', () => {
      console.log('Socket.IO connection established successfully');
      this.trigger(EVENTS.CONNECT);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket.IO connection error:', error.message);
      this.trigger(EVENTS.ERROR, error);
    });

    this.socket.on('disconnect', (reason) => {
      console.log(`Socket.IO connection disconnected. Reason: ${reason}`);
      this.trigger(EVENTS.DISCONNECT);
    });

    this.socket.on('error', (error) => {
      console.error('Socket.IO error:', error);
    });

    // Set up event listeners for all game events
    Object.values(EVENTS).forEach(event => {
      this.socket?.on(event, (data:any) => {
        console.log(`Received Socket.IO event: ${event}`, data);
        this.trigger(event, data);
      });
    });
  }

  disconnect(): void {
    if (this.socket) {
      console.log('Disconnecting Socket.IO');
      this.url = null;
      this.socket.disconnect();
      this.socket = null;
    }
  }

  on(event: string, callback: Callback): void {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }

  off(event: string, callback: Callback): void {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(cb => cb !== callback);
  }

  private trigger(event: string, data?: any): void {
    if (!this.events[event]) return;
    this.events[event].forEach(callback => callback(data));
  }

  send(event: string, data?: any): void {
    if (!this.socket?.connected) {
      console.error('Socket.IO is not connected, cannot send message');
      return;
    }

    console.log(`Sending Socket.IO event: ${event}`, data);
    this.socket.emit(event, data);
  }

  private setupBeforeUnload(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.disconnect();
      });
    }
  }

  public get isConnected(): boolean {
    return !!this.socket?.connected;
  }
}

// Create a singleton instance
const socketClient = new SocketIOClient();
export default socketClient; 