#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Test de build pour Roulette Russe Quiz...\n');

// Fonction pour exécuter une commande avec gestion d'erreur
function runCommand(command, description) {
  console.log(`📋 ${description}...`);
  try {
    execSync(command, { stdio: 'inherit', cwd: process.cwd() });
    console.log(`✅ ${description} - SUCCÈS\n`);
    return true;
  } catch (error) {
    console.error(`❌ ${description} - ÉCHEC\n`);
    return false;
  }
}

// Fonction pour vérifier l'existence d'un fichier
function checkFile(filePath, description) {
  if (fs.existsSync(filePath)) {
    console.log(`✅ ${description} - TROUVÉ\n`);
    return true;
  } else {
    console.error(`❌ ${description} - MANQUANT\n`);
    return false;
  }
}

// Tests de build
let allTestsPassed = true;

// 1. Test de build du client
allTestsPassed = runCommand('npm run build --workspace=client', 'Build du client Next.js') && allTestsPassed;

// 2. Vérification des fichiers de build du client
allTestsPassed = checkFile('./client/.next', 'Dossier .next du client') && allTestsPassed;
allTestsPassed = checkFile('./client/.next/standalone', 'Build standalone du client') && allTestsPassed;

// 3. Test de build du serveur
allTestsPassed = runCommand('npm run build --workspace=server', 'Build du serveur TypeScript') && allTestsPassed;

// 4. Vérification des fichiers de build du serveur
allTestsPassed = checkFile('./server/dist', 'Dossier dist du serveur') && allTestsPassed;
allTestsPassed = checkFile('./server/dist/server/src/index.js', 'Fichier index.js du serveur') && allTestsPassed;

// 5. Test de linting TypeScript du serveur
allTestsPassed = runCommand('npx tsc --noEmit -p ./server/tsconfig.json', 'Vérification TypeScript du serveur') && allTestsPassed;

// Résultat final
console.log('='.repeat(50));
if (allTestsPassed) {
  console.log('🎉 TOUS LES TESTS DE BUILD SONT PASSÉS !');
  console.log('✅ L\'application est prête pour le déploiement');
  process.exit(0);
} else {
  console.log('❌ CERTAINS TESTS DE BUILD ONT ÉCHOUÉ');
  console.log('🔧 Veuillez corriger les erreurs avant le déploiement');
  process.exit(1);
} 