const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');

// Import game logic
const {
  EVENTS,
  handleCreateRoom,
  handleJoinRoom,
  handleStartGame,
  handleSubmitAnswer,
  handlePlayRoulette,
  handleNextQuestion,
  handlePlayerDisconnect,
  rooms
} = require('./src/server/game');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = 3000;

// Prepare Next.js app
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(handle);
  const io = new Server(server, {
    path: '/api/socket',
    cors: {
      origin: `http://${hostname}:${port}`,
      methods: ['GET', 'POST']
    },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000,
    pingInterval: 25000,
    connectTimeout: 45000,
  });

  io.on('connection', (socket) => {
    console.log('Socket.IO: Client connection attempt received.');
    console.log('Client connected with ID:', socket.id);
    socket.on('join_room', (data) => {
      console.log(`Received event: join_room from client ${socket.id}`, data);
      handleJoinRoom(data, socket);
    });
    socket.on('create_room', (data) => {
      console.log(`Received event: create_room from client ${socket.id}`, data);
      handleCreateRoom(data, socket);
    });
    socket.on('start_game', (data) => {
      console.log(`Received event: start_game from client ${socket.id}`, data);
      handleStartGame(data, socket);
    });
    socket.on('submit_answer', (data) => {
      console.log(`Received event: submit_answer from client ${socket.id}`, data);
      handleSubmitAnswer(data, socket);
    });
    socket.on('play_roulette', (data) => {
      console.log(`Received event: play_roulette from client ${socket.id}`, data);
      handlePlayRoulette(data, socket);
    });
    socket.on('next_question', (data) => {
      console.log(`Received event: next_question from client ${socket.id}`, data);
      handleNextQuestion(data, socket);
    });
    socket.on('disconnect', (reason) => {
      console.log(`Client ${socket.id} disconnected. Reason: ${reason}`);
      // Check if we have room and player IDs before calling disconnect handler
      if (socket.roomId && socket.playerId) {
        handlePlayerDisconnect(socket.roomId, socket.playerId);
      }
    });

    // Handle Socket.IO messages
    /*Object.values(EVENTS).forEach(event => {
      socket.on(event, (data) => {
        console.log(`Received event: ${event} from client ${socket.id}`, data);
        
        // Route to appropriate handler
        switch (event) {
          case EVENTS.JOIN_ROOM:
            handleJoinRoom(data, socket);
            break;
            
          case EVENTS.CREATE_ROOM:
            handleCreateRoom(data, socket);
            break;
            
          case EVENTS.START_GAME:
            handleStartGame(data, socket);
            break;
            
          case EVENTS.SUBMIT_ANSWER:
            handleSubmitAnswer(data, socket);
            break;
            
          case EVENTS.PLAY_ROULETTE:
            handlePlayRoulette(data, socket);
            break;
            
          case EVENTS.NEXT_QUESTION:
            handleNextQuestion(data, socket);
            break;
            
          default:
            console.log(`Unknown event type: ${event}`);
        }
      });
    });*/
    

    // Handle errors
    socket.on('error', (error) => {
      console.error('Socket.IO: Server-side socket error:', error);
    });
  });
  
  // Log any server-level errors
  io.engine.on('connection_error', (err) => {
    console.error('Socket.IO: Engine connection error:', err);
  });
  
  // Start the server
  server.listen(port, () => {
    console.log(`> Next.js and Socket.IO server ready on http://${hostname}:${port}`);
  });
}); 