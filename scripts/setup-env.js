#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔧 Configuration des variables d\'environnement...\n');

// Configuration des chemins
const clientEnvExample = path.join(__dirname, '../client/env.example');
const clientEnvLocal = path.join(__dirname, '../client/.env.local');
const serverEnvExample = path.join(__dirname, '../server/env.example');
const serverEnv = path.join(__dirname, '../server/.env');

// Fonction pour copier un fichier
function copyFile(source, destination) {
  try {
    if (fs.existsSync(source)) {
      fs.copyFileSync(source, destination);
      console.log(`✅ ${destination} créé avec succès`);
      return true;
    } else {
      console.log(`❌ Fichier source non trouvé: ${source}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ Erreur lors de la création de ${destination}:`, error.message);
    return false;
  }
}

// Fonction pour vérifier si un fichier existe
function fileExists(filePath) {
  return fs.existsSync(filePath);
}

// Configuration du client
console.log('📱 Configuration du client...');
if (fileExists(clientEnvLocal)) {
  console.log('⚠️  client/.env.local existe déjà, ignoré');
} else {
  copyFile(clientEnvExample, clientEnvLocal);
}

// Configuration du serveur
console.log('\n🖥️  Configuration du serveur...');
if (fileExists(serverEnv)) {
  console.log('⚠️  server/.env existe déjà, ignoré');
} else {
  copyFile(serverEnvExample, serverEnv);
}

console.log('\n🎉 Configuration terminée !');
console.log('\n📋 Prochaines étapes:');
console.log('1. Vérifiez les fichiers .env créés');
console.log('2. Modifiez les valeurs si nécessaire');
console.log('3. Démarrez le serveur: cd server && npm run dev');
console.log('4. Démarrez le client: cd client && npm run dev');
console.log('\n📖 Pour plus d\'informations, consultez ENV_SETUP.md'); 