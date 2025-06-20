#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🧪 Test de configuration production pour Roulette Russe Quiz...\n');

// Vérifier la structure des dossiers
const checks = [
  {
    name: 'Dossier .next du client',
    path: 'client/.next',
    required: true
  },
  {
    name: 'Fichier index.html Next.js',
    path: 'client/.next/server/app/index.html',
    required: true
  },
  {
    name: 'Dossier public du client',
    path: 'client/public',
    required: true
  },
  {
    name: 'Dossier dist du serveur',
    path: 'server/dist',
    required: true
  },
  {
    name: 'Fichier index.js du serveur',
    path: 'server/dist/index.js',
    required: true
  },
  {
    name: 'Dossier types',
    path: 'types',
    required: true
  }
];

let allPassed = true;

checks.forEach(check => {
  const exists = fs.existsSync(check.path);
  const status = exists ? '✅' : '❌';
  const result = exists ? 'TROUVÉ' : 'MANQUANT';
  
  console.log(`${status} ${check.name}: ${result}`);
  
  if (!exists && check.required) {
    allPassed = false;
  }
});

console.log('\n📋 Vérification des chemins de production...');

// Vérifier que le serveur peut accéder aux fichiers
const productionPaths = [
  '../../client/.next/server/app/index.html',
  '../../client/public/index.html',
  '../../client/.next',
  '../../client/public'
];

productionPaths.forEach(prodPath => {
  const fullPath = path.join(__dirname, '../server/dist', prodPath);
  const exists = fs.existsSync(fullPath);
  const status = exists ? '✅' : '❌';
  console.log(`${status} ${prodPath}: ${exists ? 'ACCESSIBLE' : 'INACCESSIBLE'}`);
  
  if (!exists) {
    allPassed = false;
  }
});

console.log('\n==================================================');

if (allPassed) {
  console.log('🎉 CONFIGURATION PRODUCTION VALIDÉE !');
  console.log('✅ Tous les fichiers nécessaires sont présents');
  console.log('✅ Les chemins de production sont corrects');
  console.log('✅ Prêt pour le déploiement Docker');
} else {
  console.log('❌ PROBLÈMES DÉTECTÉS DANS LA CONFIGURATION');
  console.log('⚠️  Vérifiez que tous les builds ont été effectués');
  process.exit(1);
} 