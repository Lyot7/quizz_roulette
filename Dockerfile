# Étape 1: Build du client Next.js
FROM node:18-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install --ignore-scripts
COPY client ./
COPY types /app/types
COPY tsconfig.root.json /app/
RUN npm run build

# Étape 2: Build du serveur
FROM node:18-alpine AS server-builder
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --ignore-scripts
COPY server ./
COPY types /app/types
COPY tsconfig.root.json /app/
RUN npm run build

# Étape 3: Image de production
FROM node:18-alpine AS production
WORKDIR /app

# Copier le package.json racine
COPY package*.json ./

# Installer les dépendances de production
RUN npm ci --omit=dev

# Copier les builds
COPY --from=client-builder /app/client/.next ./client/.next
COPY --from=client-builder /app/client/public ./client/public
COPY --from=client-builder /app/client/next.config.js ./client/
COPY --from=client-builder /app/client/tailwind.config.js ./client/
COPY --from=client-builder /app/client/postcss.config.js ./client/
COPY --from=client-builder /app/client/tsconfig.json ./client/
COPY --from=client-builder /app/client/node_modules ./client/node_modules
COPY --from=server-builder /app/server/dist ./server/dist
COPY --from=server-builder /app/server/node_modules ./server/node_modules
COPY --from=server-builder /app/types ./types

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=4000
ENV NEXT_PUBLIC_SOCKET_URL=http://localhost:4000

# Expose le port 4000
EXPOSE 4000

# Commande de démarrage
CMD ["node", "server/dist/index.js"]