#!/bin/bash

echo "=== Starting Roulette Russe Quiz Application ==="
echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo "Working directory: $(pwd)"
echo "Environment: $NODE_ENV"
echo "Port: $PORT"
echo "Socket URL: $NEXT_PUBLIC_SOCKET_URL"

# Vérifier que les builds nécessaires existent
echo "Checking build files..."

# Vérifier le build serveur
if [ ! -f "server/dist/index.js" ]; then
    echo "ERROR: Server build not found at server/dist/index.js"
    echo "Contents of server/dist:"
    ls -la server/dist/ 2>/dev/null || echo "server/dist directory not found"
    
    # Essayer l'ancien chemin
    if [ -f "server/dist/server/src/index.js" ]; then
        echo "Found server build at old path, starting from there..."
        exec node server/dist/server/src/index.js
    else
        echo "No server build found, exiting..."
        exit 1
    fi
fi

# Vérifier le build Next.js
if [ ! -f "server.js" ]; then
    echo "WARNING: Next.js standalone server.js not found"
    echo "Will start only the API server..."
else
    echo "✅ Next.js standalone build found"
fi

echo "✅ Server build found"
echo "Starting unified application on port $PORT..."

# Démarrer le serveur unifié
exec node server/dist/index.js 