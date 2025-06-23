#!/bin/bash

echo "=== Test de Production Local ==="

# Vérifier que Docker est installé
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
    exit 1
fi

echo "✅ Docker est installé"

# Build des images
echo "🔨 Building des images Docker..."

echo "Building serveur..."
docker build --no-cache -f Dockerfile.server -t roulette-server . || {
    echo "❌ Erreur lors du build du serveur"
    exit 1
}

echo "Building client..."
docker build --no-cache -f Dockerfile.client -t roulette-client . || {
    echo "❌ Erreur lors du build du client"
    exit 1
}

echo "✅ Images buildées avec succès"

# Démarrer les services
echo "🚀 Démarrage des services..."

# Arrêter les conteneurs existants
docker stop roulette-server roulette-client 2>/dev/null || true
docker rm roulette-server roulette-client 2>/dev/null || true

# Démarrer le serveur
echo "Démarrage du serveur sur le port 4000..."
docker run -d --name roulette-server -p 4000:4000 \
  -e NODE_ENV=production \
  -e PORT=4000 \
  -e NEXT_PUBLIC_SOCKET_URL=http://localhost:4000 \
  roulette-server

# Attendre que le serveur démarre
echo "⏳ Attente du démarrage du serveur..."
sleep 10

# Tester le serveur
echo "🧪 Test du serveur..."
if curl -f http://localhost:4000/health > /dev/null 2>&1; then
    echo "✅ Serveur fonctionne"
    curl -s http://localhost:4000/health | jq . || curl -s http://localhost:4000/health
else
    echo "❌ Serveur ne répond pas"
    echo "Logs du serveur:"
    docker logs roulette-server
    exit 1
fi

# Démarrer le client
echo "Démarrage du client sur le port 3000..."
docker run -d --name roulette-client -p 3000:3000 \
  -e NODE_ENV=production \
  -e PORT=3000 \
  -e NEXT_PUBLIC_SOCKET_URL=http://localhost:4000 \
  roulette-client

# Attendre que le client démarre
echo "⏳ Attente du démarrage du client..."
sleep 10

# Tester le client
echo "🧪 Test du client..."
if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Client fonctionne"
else
    echo "❌ Client ne répond pas"
    echo "Logs du client:"
    docker logs roulette-client
    exit 1
fi

echo ""
echo "🎉 Tests de production réussis !"
echo ""
echo "📊 Services disponibles :"
echo "   Serveur API: http://localhost:4000"
echo "   Client Next.js: http://localhost:3000"
echo "   Health Check: http://localhost:4000/health"
echo ""
echo "📝 Logs disponibles avec :"
echo "   docker logs roulette-server"
echo "   docker logs roulette-client"
echo ""
echo "🛑 Pour arrêter :"
echo "   docker stop roulette-server roulette-client"
echo "   docker rm roulette-server roulette-client" 