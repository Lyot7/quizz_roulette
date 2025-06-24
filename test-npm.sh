#!/bin/bash

echo "🧪 Test déploiement Node.js avec npm (comme Coolify)"
echo "================================================="

# Vérifier Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js n'est pas installé"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ npm n'est pas installé"
    exit 1
fi

echo "✅ Node.js $(node --version)"
echo "✅ npm $(npm --version)"

# Nettoyer les anciennes instances
echo "🧹 Nettoyage des processus existants..."
pkill -f "node server/dist/server/src/index.js" 2>/dev/null || true
sleep 2

# Installation des dépendances
echo "📦 Installation des dépendances..."
npm install || {
    echo "❌ Erreur lors de l'installation des dépendances"
    exit 1
}

# Build
echo "🔨 Build de l'application..."
npm run build || {
    echo "❌ Erreur lors du build"
    exit 1
}

echo "✅ Build réussi"

# Vérifier que les fichiers de build existent
echo "🔍 Vérification des fichiers de build..."

if [ ! -f "server/dist/server/src/index.js" ]; then
    echo "❌ Build serveur introuvable"
    exit 1
fi

if [ ! -d "client/.next" ]; then
    echo "❌ Build client introuvable"
    exit 1
fi

echo "✅ Fichiers de build trouvés"

# Démarrage en arrière-plan (sans variables d'environnement)
echo "🚀 Démarrage de l'application..."
npm start &
SERVER_PID=$!

echo "⏳ Attente du démarrage (15s)..."
sleep 15

# Tests des endpoints
echo "🔍 Test des endpoints..."

# Test health check
echo "- Test /health:"
if curl -f http://localhost:4000/health >/dev/null 2>&1; then
    echo "  ✅ /health OK"
    echo "  Réponse:"
    curl -s http://localhost:4000/health | head -5 | sed 's/^/    /'
else
    echo "  ❌ /health KO"
fi

echo ""

# Test ping
echo "- Test /ping:"
if curl -f http://localhost:4000/ping >/dev/null 2>&1; then
    echo "  ✅ /ping OK ($(curl -s http://localhost:4000/ping))"
else
    echo "  ❌ /ping KO"
fi

# Test page principale
echo "- Test / (page principale):"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:4000/)
if [ "$HTTP_CODE" = "200" ]; then
    echo "  ✅ Page principale OK (HTTP $HTTP_CODE)"
else
    echo "  ❌ Page principale KO (HTTP $HTTP_CODE)"
fi

# Afficher les logs du processus (s'il tourne encore)
echo ""
if kill -0 $SERVER_PID 2>/dev/null; then
    echo "📊 Statut du serveur: ✅ Actif (PID: $SERVER_PID)"
else
    echo "📊 Statut du serveur: ❌ Arrêté"
fi

# Nettoyage
echo ""
echo "🧹 Arrêt de l'application..."
kill $SERVER_PID 2>/dev/null || true
sleep 2

echo ""
echo "✅ Test terminé"
echo ""
echo "📋 Configuration pour Coolify:"
echo "   Build Command: npm run build"
echo "   Start Command: npm start"
echo "   Port: 4000"
echo "   Health Check: /health"
echo "   🎯 AUCUNE variable d'environnement nécessaire !" 