#!/bin/bash

echo "=== Starting Roulette Russe Quiz Client ==="
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo "Working directory: $(pwd)"
echo "Environment: $NODE_ENV"
echo "Port: $PORT"
echo "Socket URL: $NEXT_PUBLIC_SOCKET_URL"

# Vérifier que les fichiers nécessaires existent
if [ ! -f "server.js" ]; then
    echo "ERROR: Next.js server.js not found!"
    echo "Contents of current directory:"
    ls -la
    exit 1
fi

if [ ! -d ".next" ]; then
    echo "ERROR: .next directory not found!"
    echo "Contents of current directory:"
    ls -la
    exit 1
fi

echo "Next.js build found, starting..."
echo "Starting Next.js on port $PORT..."
exec node server.js 