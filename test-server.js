const fs = require('fs');
const path = require('path');

const clientBuildPath = path.join(__dirname, 'client/.next');
const clientPublicPath = path.join(__dirname, 'client/public');

console.log('=== Test de la structure des fichiers ===');
console.log('Client build path:', clientBuildPath);
console.log('Client public path:', clientPublicPath);

// Vérifier les dossiers principaux
console.log('\n--- Dossiers principaux ---');
console.log('Build directory exists:', fs.existsSync(clientBuildPath));
console.log('Public directory exists:', fs.existsSync(clientPublicPath));

// Vérifier les fichiers HTML générés
console.log('\n--- Fichiers HTML générés ---');
const serverAppPath = path.join(clientBuildPath, 'server/app');
if (fs.existsSync(serverAppPath)) {
  const files = fs.readdirSync(serverAppPath);
  const htmlFiles = files.filter(f => f.endsWith('.html'));
  console.log('HTML files found:', htmlFiles);
  
  // Vérifier les routes spécifiques avec la nouvelle structure
  const routes = ['/', '/create', '/join', '/offline'];
  routes.forEach(route => {
    let filePath;
    if (route === '/') {
      filePath = path.join(serverAppPath, 'index.html');
    } else {
      const routePath = route.replace(/^\//, '');
      filePath = path.join(serverAppPath, `${routePath}.html`);
    }
    console.log(`${route} exists:`, fs.existsSync(filePath));
  });
} else {
  console.log('Server app directory not found');
}

// Vérifier les fichiers publics
console.log('\n--- Fichiers publics ---');
const publicFiles = ['favicon.ico', 'manifest.json', 'sw.js', 'robots.txt'];
publicFiles.forEach(file => {
  const filePath = path.join(clientPublicPath, file);
  console.log(`${file} exists:`, fs.existsSync(filePath));
});

console.log('\n=== Test terminé ==='); 