#!/usr/bin/env node


/**
 * Production startup script for Roulette Russe Quiz
 * Ensures proper environment variables and error handling
 */

// Set production environment
process.env.NODE_ENV = 'production';

const path = require('path');
const fs = require('fs');

// Log startup information
console.log('🚀 Starting Roulette Russe Quiz in PRODUCTION mode...');
console.log(`📁 Working directory: ${process.cwd()}`);
console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
console.log(`🔧 Node version: ${process.version}`);

// Check if required files exist
const serverDistPath = path.join(__dirname, 'server', 'dist', 'server', 'src', 'index.js');
const clientPath = path.join(__dirname, 'client');

if (!fs.existsSync(serverDistPath)) {
  console.error('❌ Server build not found. Please run: npm run build');
  console.error(`Expected path: ${serverDistPath}`);
  process.exit(1);
}

if (!fs.existsSync(clientPath)) {
  console.error('❌ Client directory not found');
  process.exit(1);
}

console.log('✅ All required files found');

// Start the server
try {
  require(serverDistPath);
} catch (error) {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
} 