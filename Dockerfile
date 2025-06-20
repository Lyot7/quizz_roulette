# Dockerfile pour le déploiement de l'application Roulette Russe Quiz

# Étape 1: Build du client Next.js
FROM node:18-alpine AS client-builder
WORKDIR /app
COPY package*.json ./
COPY client/package*.json ./client/
COPY server/package*.json ./server/
RUN npm ci --only=production

# Copier le code source
COPY . .

# Build du client
WORKDIR /app/client
RUN npm run build

# Étape 2: Build du serveur
FROM node:18-alpine AS server-builder
WORKDIR /app
COPY package*.json ./
COPY server/package*.json ./server/
RUN npm ci

# Copier le code source
COPY . .

# Build du serveur
WORKDIR /app/server
RUN npm run build

# Étape 3: Image de production
FROM node:18-alpine AS production
WORKDIR /app

# Installer les dépendances de production
COPY package*.json ./
COPY server/package*.json ./server/
RUN npm ci --only=production

# Copier les builds
COPY --from=client-builder /app/client/.next ./client/.next
COPY --from=client-builder /app/client/public ./client/public
COPY --from=server-builder /app/server/dist ./server/dist

# Copier les fichiers de configuration
COPY --from=client-builder /app/client/next.config.js ./client/
COPY --from=client-builder /app/client/tailwind.config.js ./client/
COPY --from=client-builder /app/client/postcss.config.js ./client/
COPY --from=client-builder /app/client/tsconfig.json ./client/

# Copier les types partagés
COPY --from=client-builder /app/types ./types

# Exposer le port
EXPOSE 4000

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=4000

# Commande de démarrage
CMD ["npm", "start"] 