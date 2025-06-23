#!/bin/bash

echo "=== Starting Roulette Russe Quiz Server ==="
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo "Working directory: $(pwd)"
echo "Environment: $NODE_ENV"
echo "Port: $PORT"
echo "Socket URL: $NEXT_PUBLIC_SOCKET_URL"

# Vérifier que les fichiers nécessaires existent
if [ ! -f "server/dist/server/src/index.js" ]; then
    echo "ERROR: Server build not found!"
    echo "Contents of server/dist:"
    ls -la server/dist/ || echo "server/dist directory not found"
    echo "Contents of server/dist/server:"
    ls -la server/dist/server/ || echo "server/dist/server directory not found"
    echo "Contents of server/dist/server/src:"
    ls -la server/dist/server/src/ || echo "server/dist/server/src directory not found"
    exit 1
fi

echo "Server build found, starting..."
echo "Starting server on port $PORT..."
exec node server/dist/server/src/index.js 