const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting servers for testing...');

// Start server
const serverProcess = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, '../server'),
  stdio: 'inherit',
  shell: true
});

// Start client
const clientProcess = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, '../client'),
  stdio: 'inherit',
  shell: true
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping servers...');
  serverProcess.kill('SIGINT');
  clientProcess.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Stopping servers...');
  serverProcess.kill('SIGTERM');
  clientProcess.kill('SIGTERM');
  process.exit(0);
});

// Handle server errors
serverProcess.on('error', (error) => {
  console.error('❌ Server error:', error);
});

clientProcess.on('error', (error) => {
  console.error('❌ Client error:', error);
});

console.log('✅ Servers started. Press Ctrl+C to stop.'); 