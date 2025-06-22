const { io } = require('socket.io-client');

console.log('Testing Socket.IO connection...');

const socket = io('http://localhost:4000', {
  transports: ['polling', 'websocket'],
  timeout: 10000,
});

socket.on('connect', () => {
  console.log('✅ Connected successfully!');
  console.log('Socket ID:', socket.id);
  
  // Test d'envoi d'un événement
  socket.emit('ping');
});

socket.on('pong', () => {
  console.log('✅ Received pong response!');
  socket.disconnect();
  process.exit(0);
});

socket.on('disconnect', (reason) => {
  if (reason !== 'io client disconnect') {
    console.log('❌ Disconnected:', reason);
    process.exit(1);
  } else {
    console.log('✅ Disconnected gracefully');
  }
});

socket.on('connect_error', (error) => {
  console.log('❌ Connection error:', error.message);
  process.exit(1);
});

// Timeout après 10 secondes
setTimeout(() => {
  console.log('❌ Timeout - no response');
  socket.disconnect();
  process.exit(1);
}, 10000); 