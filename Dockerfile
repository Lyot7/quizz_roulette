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

# Installation des dépendances système nécessaires
RUN apk add --no-cache bash

COPY package*.json ./
RUN npm ci --omit=dev

# Copie du build Next.js et des assets à la racine
COPY --from=client-builder /app/client/.next ./.next
COPY --from=client-builder /app/client/public ./public
COPY --from=client-builder /app/client/next.config.js ./
COPY --from=client-builder /app/client/package.json ./
COPY --from=client-builder /app/client/node_modules ./node_modules

# Copie du build serveur
COPY --from=server-builder /app/server/dist ./server/dist
COPY --from=server-builder /app/server/node_modules ./server/node_modules
COPY --from=server-builder /app/types ./types

# Copie du script de démarrage
COPY start.sh ./
RUN chmod +x start.sh

# Variables d'environnement
ENV NODE_ENV=production
ENV PORT=4000
ENV NEXT_PUBLIC_SOCKET_URL=http://localhost:4000

EXPOSE 4000

# Utiliser le script de démarrage explicite
CMD ["./start.sh"]