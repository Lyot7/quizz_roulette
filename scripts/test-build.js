#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🧪 Test de build pour Roulette Russe Quiz...\n');

// Fonction pour exécuter une commande avec gestion d'erreur
function runCommand(command, description) {
  try {
    console.log(`📦 ${description}...`);
    execSync(command, { stdio: 'inherit', cwd: process.cwd() });
    console.log(`✅ ${description} - SUCCÈS\n`);
    return true;
  } catch (error) {
    console.log(`❌ ${description} - ÉCHEC\n`);
    return false;
  }
}

// Fonction pour vérifier l'existence d'un fichier/dossier
function checkFile(filePath, description) {
  const exists = fs.existsSync(filePath);
  const status = exists ? '✅' : '❌';
  console.log(`${status} ${description}: ${exists ? 'TROUVÉ' : 'MANQUANT'}`);
  return exists;
}

console.log('🔧 Nettoyage des builds précédents...');
try {
  // Nettoyer les builds précédents
  if (fs.existsSync('client/.next')) {
    fs.rmSync('client/.next', { recursive: true, force: true });
    console.log('✅ Dossier client/.next supprimé');
  }
  if (fs.existsSync('server/dist')) {
    fs.rmSync('server/dist', { recursive: true, force: true });
    console.log('✅ Dossier server/dist supprimé');
  }
} catch (error) {
  console.log('⚠️  Erreur lors du nettoyage:', error.message);
}

console.log('\n📦 Installation des dépendances...');
const installSuccess = runCommand('npm install', 'Installation des dépendances');

if (!installSuccess) {
  console.log('❌ Échec de l\'installation des dépendances');
  process.exit(1);
}

console.log('\n🏗️  Build du client Next.js...');
const clientBuildSuccess = runCommand('npm run build --workspace=client', 'Build du client');

if (!clientBuildSuccess) {
  console.log('❌ Échec du build du client');
  process.exit(1);
}

console.log('\n🏗️  Build du serveur...');
const serverBuildSuccess = runCommand('npm run build --workspace=server', 'Build du serveur');

if (!serverBuildSuccess) {
  console.log('❌ Échec du build du serveur');
  process.exit(1);
}

console.log('\n📋 Vérification des fichiers de build...');

const checks = [
  { path: 'client/.next', description: 'Dossier .next du client' },
  { path: 'client/.next/server/app/index.html', description: 'Fichier index.html Next.js' },
  { path: 'client/public', description: 'Dossier public du client' },
  { path: 'server/dist', description: 'Dossier dist du serveur' },
  { path: 'server/dist/server/src/index.js', description: 'Fichier index.js du serveur' },
  { path: 'types', description: 'Dossier types' }
];

let allChecksPassed = true;

checks.forEach(check => {
  if (!checkFile(check.path, check.description)) {
    allChecksPassed = false;
  }
});

console.log('\n🔍 Vérification des chemins de production...');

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
    allChecksPassed = false;
  }
});

console.log('\n==================================================');

if (allChecksPassed) {
  console.log('🎉 BUILD VALIDÉ AVEC SUCCÈS !');
  console.log('✅ Tous les builds ont réussi');
  console.log('✅ Tous les fichiers nécessaires sont présents');
  console.log('✅ Les chemins de production sont corrects');
  console.log('✅ Prêt pour le déploiement Docker');
} else {
  console.log('❌ PROBLÈMES DÉTECTÉS DANS LE BUILD');
  console.log('⚠️  Vérifiez les erreurs ci-dessus');
  process.exit(1);
} 