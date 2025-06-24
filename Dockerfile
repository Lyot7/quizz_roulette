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

# Étape 3: Image de production unifiée
FROM node:18-alpine AS production
WORKDIR /app

# Installation des dépendances système nécessaires
RUN apk add --no-cache bash curl

# Copie du build Next.js standalone
COPY --from=client-builder /app/client/.next/standalone ./
COPY --from=client-builder /app/client/.next/static ./.next/static
COPY --from=client-builder /app/client/public ./public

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
ENV NEXT_PUBLIC_SOCKET_URL=https://roulette-next.xyz-agency.com

# Health check pour Coolify
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:4000/health || exit 1

EXPOSE 4000

# Utiliser le script de démarrage
CMD ["./start.sh"]