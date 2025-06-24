#!/bin/bash

echo "🧪 Test de la configuration unifiée"
echo "=================================="

# Vérifier les prérequis
if ! command -v docker &> /dev/null; then
    echo "❌ Docker n'est pas installé"
    exit 1
fi

echo "✅ Docker est disponible"

# Nettoyer les anciens containers
echo "🧹 Nettoyage des anciens containers..."
docker stop roulette-test 2>/dev/null || true
docker rm roulette-test 2>/dev/null || true
docker rmi roulette-russe 2>/dev/null || true

# Build de l'image
echo "🔨 Build de l'image Docker..."
docker build --no-cache -t roulette-russe . || {
    echo "❌ Erreur lors du build"
    exit 1
}

echo "✅ Build réussi"

# Test de démarrage
echo "🚀 Test de démarrage..."
docker run -d --name roulette-test -p 4000:4000 \
    -e NODE_ENV=production \
    -e PORT=4000 \
    -e NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com \
    roulette-russe || {
    echo "❌ Erreur lors du démarrage"
    exit 1
}

echo "⏳ Attente du démarrage (30s)..."
sleep 30

# Test des endpoints
echo "🔍 Test des endpoints..."

echo "- Test /health:"
if curl -f http://localhost:4000/health >/dev/null 2>&1; then
    echo "  ✅ /health OK"
    curl -s http://localhost:4000/health | head -3
else
    echo "  ❌ /health KO"
fi

echo "- Test /ping:"
if curl -f http://localhost:4000/ping >/dev/null 2>&1; then
    echo "  ✅ /ping OK"
else
    echo "  ❌ /ping KO"
fi

echo "- Test / (page principale):"
if curl -f http://localhost:4000/ >/dev/null 2>&1; then
    echo "  ✅ Page principale OK"
else
    echo "  ❌ Page principale KO"
fi

# Afficher les logs
echo ""
echo "📊 Logs du container (dernières 20 lignes):"
echo "============================================"
docker logs --tail 20 roulette-test

# Nettoyage
echo ""
echo "🧹 Nettoyage..."
docker stop roulette-test
docker rm roulette-test

echo ""
echo "✅ Test terminé - Vérifiez les résultats ci-dessus"
echo "📋 Configuration recommandée pour Coolify:"
echo "   Build: docker build --no-cache -t roulette-russe ."
echo "   Start: docker run -p 4000:4000 roulette-russe"
echo "   Port: 4000"
echo "   Health: /health" 